import type {
  DeleteTransactionPayload,
  InsertTransactionPayload,
  SyncQueueItem,
  UpdateTransactionPayload,
  WalletTransferPayload,
} from "@/lib/offline/types";
import { getOfflineDb } from "@/lib/offline/db";
import { isPendingItemForTransaction } from "@/lib/offline/sync-queue-helpers";
import { toInsertTransactionPayload } from "@/lib/offline/transaction-payload";

function createPendingQueueItem<T extends SyncQueueItem["type"]>(input: {
  userId: string;
  type: T;
  clientTransactionId: string;
  payload: Extract<SyncQueueItem, { type: T }>["payload"];
}): Extract<SyncQueueItem, { type: T }> {
  return {
    id: crypto.randomUUID(),
    userId: input.userId,
    type: input.type,
    clientTransactionId: input.clientTransactionId,
    payload: input.payload,
    status: "pending",
    errorMessage: null,
    createdAt: new Date().toISOString(),
  } as Extract<SyncQueueItem, { type: T }>;
}

async function listPendingItemsForTransaction(userId: string, transactionId: string) {
  const db = getOfflineDb();
  return db.syncQueue
    .where("userId")
    .equals(userId)
    .filter((item) => isPendingItemForTransaction(item, transactionId))
    .toArray();
}

export async function enqueueTransactionInsert(
  userId: string,
  clientTransactionId: string,
  payload: InsertTransactionPayload,
) {
  const db = getOfflineDb();
  const item = createPendingQueueItem({
    userId,
    type: "insert_transaction",
    clientTransactionId,
    payload,
  });
  await db.syncQueue.put(item);
  return item;
}

export async function enqueueTransactionUpdate(
  userId: string,
  payload: UpdateTransactionPayload,
) {
  const db = getOfflineDb();
  const related = await listPendingItemsForTransaction(userId, payload.transactionId);
  const pendingInsert = related.find((item) => item.type === "insert_transaction");
  const pendingUpdate = related.find((item) => item.type === "update_transaction");

  // Editing a not-yet-synced insert should mutate that insert instead of queuing an update.
  if (pendingInsert) {
    await db.syncQueue.update(pendingInsert.id, {
      payload: toInsertTransactionPayload(payload),
      status: "pending",
      errorMessage: null,
    });
    return pendingInsert;
  }

  if (pendingUpdate) {
    await db.syncQueue.update(pendingUpdate.id, {
      payload,
      status: "pending",
      errorMessage: null,
    });
    return pendingUpdate;
  }

  const item = createPendingQueueItem({
    userId,
    type: "update_transaction",
    clientTransactionId: payload.transactionId,
    payload,
  });
  await db.syncQueue.put(item);
  return item;
}

export async function enqueueWalletTransfer(userId: string, payload: WalletTransferPayload) {
  const db = getOfflineDb();
  const item = createPendingQueueItem({
    userId,
    type: "wallet_transfer",
    clientTransactionId: crypto.randomUUID(),
    payload,
  });
  await db.syncQueue.put(item);
  return item;
}

export async function enqueueTransactionDelete(
  userId: string,
  payload: DeleteTransactionPayload,
) {
  const db = getOfflineDb();
  const related = await listPendingItemsForTransaction(userId, payload.transactionId);

  // Deleting a local-only insert cancels the insert — nothing to sync later.
  const pendingInsert = related.find((item) => item.type === "insert_transaction");
  if (pendingInsert) {
    await Promise.all(related.map((item) => db.syncQueue.delete(item.id)));
    return null;
  }

  await Promise.all(
    related
      .filter((item) => item.type === "update_transaction" || item.type === "delete_transaction")
      .map((item) => db.syncQueue.delete(item.id)),
  );

  const item = createPendingQueueItem({
    userId,
    type: "delete_transaction",
    clientTransactionId: payload.transactionId,
    payload,
  });
  await db.syncQueue.put(item);
  return item;
}

async function listSyncItemsByStatus(userId: string, status: SyncQueueItem["status"]) {
  const db = getOfflineDb();
  return db.syncQueue
    .where("userId")
    .equals(userId)
    .filter((item) => item.status === status)
    .sortBy("createdAt");
}

export async function listPendingSyncItems(userId: string) {
  return listSyncItemsByStatus(userId, "pending");
}

export async function listFailedSyncItems(userId: string) {
  return listSyncItemsByStatus(userId, "failed");
}

export async function countPendingSyncItems(userId: string) {
  const items = await listPendingSyncItems(userId);
  return items.length;
}

export async function removeSyncItem(id: string) {
  const db = getOfflineDb();
  await db.syncQueue.delete(id);
}

export async function markSyncItemFailed(id: string, errorMessage: string) {
  const db = getOfflineDb();
  await db.syncQueue.update(id, {
    status: "failed",
    errorMessage,
  });
}

export async function retryFailedSyncItems(userId: string) {
  const db = getOfflineDb();
  const failedItems = await listFailedSyncItems(userId);

  await Promise.all(
    failedItems.map((item) =>
      db.syncQueue.update(item.id, {
        status: "pending",
        errorMessage: null,
      }),
    ),
  );
}
