import { syncMonthStartFromCategoryTransaction } from "@/lib/calendar";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import {
  listPendingSyncItems,
  markSyncItemFailed,
  removeSyncItem,
  retryFailedSyncItems,
} from "@/lib/offline/sync-queue";
import { SYNC_COMPLETE_EVENT } from "@/lib/offline/events";
import { toInsertTransactionPayload } from "@/lib/offline/transaction-payload";
import type { SyncQueueItem } from "@/lib/offline/types";
import { executeWalletTransfer } from "@/lib/wallets/transfer-service";
import type { SupabaseClient } from "@supabase/supabase-js";

export type SyncResult = {
  syncedCount: number;
  failedCount: number;
};

export function isBrowserOnline() {
  return typeof navigator === "undefined" ? true : navigator.onLine;
}

async function flushSyncQueueItem(
  supabase: SupabaseClient,
  userId: string,
  item: SyncQueueItem,
): Promise<"synced" | "failed"> {
  if (item.type === "insert_transaction") {
    const { error } = await supabase.from("transactions").insert({
      // Reuse the offline local id so retries are idempotent (PK conflict = already synced).
      id: item.clientTransactionId,
      user_id: userId,
      ...toInsertTransactionPayload(item.payload),
    });

    if (error) {
      const code = (error as { code?: string }).code ?? "";
      const message = (error.message ?? "").toLowerCase();
      const duplicate =
        code === "23505" ||
        message.includes("duplicate key") ||
        message.includes("unique constraint");

      if (!duplicate) {
        await markSyncItemFailed(item.id, error.message);
        return "failed";
      }
    }

    await syncMonthStartFromCategoryTransaction(
      supabase,
      userId,
      item.payload.category_id,
      item.payload.transaction_date,
    );
    await removeSyncItem(item.id);
    return "synced";
  }

  if (item.type === "update_transaction") {
    const { error } = await supabase
      .from("transactions")
      .update(toInsertTransactionPayload(item.payload))
      .eq("id", item.payload.transactionId)
      .eq("user_id", userId);

    if (error) {
      await markSyncItemFailed(item.id, error.message);
      return "failed";
    }

    await syncMonthStartFromCategoryTransaction(
      supabase,
      userId,
      item.payload.category_id,
      item.payload.transaction_date,
    );
    await removeSyncItem(item.id);
    return "synced";
  }

  if (item.type === "delete_transaction") {
    const { error } = await supabase
      .from("transactions")
      .delete()
      .eq("id", item.payload.transactionId)
      .eq("user_id", userId);

    if (error) {
      await markSyncItemFailed(item.id, error.message);
      return "failed";
    }

    await removeSyncItem(item.id);
    return "synced";
  }

  try {
    await executeWalletTransfer(supabase, {
      fromWalletId: item.payload.fromWalletId,
      toWalletId: item.payload.toWalletId,
      amount: String(item.payload.amount),
      note: item.payload.note ?? "",
      transactionDate: item.payload.transactionDate,
    });
    await removeSyncItem(item.id);
    return "synced";
  } catch (transferError) {
    await markSyncItemFailed(
      item.id,
      transferError instanceof Error ? transferError.message : "offline.errSyncTransfer",
    );
    return "failed";
  }
}

export async function flushOfflineSyncQueue(): Promise<SyncResult> {
  if (!isBrowserOnline()) {
    return { syncedCount: 0, failedCount: 0 };
  }

  const supabase = createClient();
  const user = await requireAuthenticatedUser(supabase);
  await retryFailedSyncItems(user.id);

  const pendingItems = await listPendingSyncItems(user.id);
  let syncedCount = 0;
  let failedCount = 0;

  for (const item of pendingItems) {
    const result = await flushSyncQueueItem(supabase, user.id, item);
    if (result === "synced") {
      syncedCount += 1;
    } else {
      failedCount += 1;
    }
  }

  if (syncedCount > 0 || failedCount > 0) {
    window.dispatchEvent(
      new CustomEvent(SYNC_COMPLETE_EVENT, {
        detail: { syncedCount, failedCount },
      }),
    );
  }

  return { syncedCount, failedCount };
}
