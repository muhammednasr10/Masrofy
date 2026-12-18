import type { SupabaseClient } from "@supabase/supabase-js";
import { getCustodyWalletRemaining } from "@/lib/custody/balance";
import {
  custodyCommandTodayKey,
  insertCustodyMovement,
  loadCustodyAllocations,
  syncCustodyStatus,
  upsertCustodyAllocation,
} from "@/lib/custody/commands-shared";
import { translatorForLocale } from "@/lib/i18n/locale-translator";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { roundMoney } from "@/lib/utils/money";

const noteT = translatorForLocale("ar");

export type AdjustCustodyClaimInput = {
  custodyId: string;
  walletId: string;
  amount: number;
  movementDate: string;
  note?: string | null;
  /** When true, amount reduces the claim (acknowledge overspend). Default true. */
  reduce?: boolean;
};

/**
 * Adjust custody claim without moving cash — used to acknowledge money already spent
 * from custody (deficit repair) or to correct a claim.
 */
export async function adjustCustodyClaim(
  supabase: SupabaseClient,
  input: AdjustCustodyClaimInput,
) {
  const user = await requireAuthenticatedUser(supabase);
  const amount = roundMoney(input.amount);
  if (!(amount > 0)) {
    throw new Error("custody.errAdjustPositive");
  }

  const remaining = getCustodyWalletRemaining(
    input.custodyId,
    input.walletId,
    await loadCustodyAllocations(supabase, input.custodyId),
  );

  const next = input.reduce === false ? remaining + amount : remaining - amount;
  if (next < -0.001) {
    throw new Error("custody.errAdjustExceedsRemaining");
  }

  await upsertCustodyAllocation(
    supabase,
    user.id,
    input.custodyId,
    input.walletId,
    Math.max(0, next),
  );

  await insertCustodyMovement(supabase, {
    userId: user.id,
    custodyId: input.custodyId,
    walletId: input.walletId,
    amount,
    kind: "adjust",
    movementDate: input.movementDate || custodyCommandTodayKey(),
    note:
      input.note?.trim() ||
      (input.reduce === false
        ? noteT("custody.noteAdjustIncrease")
        : noteT("custody.noteAdjustDecrease")),
  });

  await syncCustodyStatus(supabase, input.custodyId);
}

export type SpendCustodyTowardExpenseInput = {
  expenseTransactionId: string;
  walletId: string;
  movementDate: string;
  note?: string | null;
  lines: Array<{ custodyId: string; amount: number }>;
  /**
   * When true (default for edits), restore any prior spend movements for this
   * expense before applying the new lines so funding is not double-decremented.
   */
  replaceExisting?: boolean;
};

function isMissingDecrementRpc(error: { code?: string; message?: string } | null) {
  if (!error) {
    return false;
  }
  const message = (error.message ?? "").toLowerCase();
  return (
    error.code === "PGRST202" ||
    message.includes("decrement_custody_wallet_balance") ||
    message.includes("could not find the function")
  );
}

async function decrementCustodyAllocation(
  supabase: SupabaseClient,
  userId: string,
  custodyId: string,
  walletId: string,
  amount: number,
) {
  const { error } = await supabase.rpc("decrement_custody_wallet_balance", {
    p_custody_id: custodyId,
    p_wallet_id: walletId,
    p_amount: amount,
  });

  if (!error) {
    return;
  }

  if (error.message?.includes("custody_decrement_exceeds_remaining")) {
    throw new Error("custody.errFundingExceedsRemaining");
  }

  if (!isMissingDecrementRpc(error)) {
    throw new Error(error.message);
  }

  // Pre-058 fallback: read-check-write (not race-safe).
  const remaining = getCustodyWalletRemaining(
    custodyId,
    walletId,
    await loadCustodyAllocations(supabase, custodyId),
  );

  if (amount > remaining + 0.001) {
    throw new Error("custody.errFundingExceedsRemaining");
  }

  await upsertCustodyAllocation(supabase, userId, custodyId, walletId, remaining - amount);
}

async function restoreCustodyAllocation(
  supabase: SupabaseClient,
  userId: string,
  custodyId: string,
  walletId: string,
  amount: number,
) {
  const remaining = getCustodyWalletRemaining(
    custodyId,
    walletId,
    await loadCustodyAllocations(supabase, custodyId),
  );
  await upsertCustodyAllocation(supabase, userId, custodyId, walletId, remaining + amount);
}

type SpendMovementRow = {
  id: string;
  custody_id: string;
  wallet_id: string;
  amount: number;
};

/** Restore claim balances and delete prior spend movements for an expense. */
export async function clearCustodyFundingForExpense(
  supabase: SupabaseClient,
  expenseTransactionId: string,
) {
  const user = await requireAuthenticatedUser(supabase);
  const { data, error } = await supabase
    .from("custody_movements")
    .select("id, custody_id, wallet_id, amount")
    .eq("transaction_id", expenseTransactionId)
    .eq("kind", "spend");

  if (error) {
    throw new Error(error.message);
  }

  const rows = (data ?? []) as SpendMovementRow[];
  if (rows.length === 0) {
    return;
  }

  for (const row of rows) {
    await restoreCustodyAllocation(
      supabase,
      user.id,
      row.custody_id,
      row.wallet_id,
      Number(row.amount),
    );
  }

  const { error: deleteError } = await supabase
    .from("custody_movements")
    .delete()
    .in(
      "id",
      rows.map((row) => row.id),
    );

  if (deleteError) {
    throw new Error(deleteError.message);
  }

  for (const custodyId of new Set(rows.map((row) => row.custody_id))) {
    await syncCustodyStatus(supabase, custodyId);
  }
}

/**
 * Reduce custody claims after a normal expense removed the cash from the wallet.
 * Does NOT insert another cash transaction — the expense already did that.
 * Prefers atomic RPC from migration 058 when available.
 *
 * Multi-line: if a later line fails, earlier decrements in this call are restored.
 */
export async function spendCustodyTowardExpense(
  supabase: SupabaseClient,
  input: SpendCustodyTowardExpenseInput,
) {
  const user = await requireAuthenticatedUser(supabase);
  const date = input.movementDate || custodyCommandTodayKey();

  if (input.replaceExisting) {
    await clearCustodyFundingForExpense(supabase, input.expenseTransactionId);
  }

  if (!input.lines.length) {
    return;
  }

  const applied: Array<{ custodyId: string; walletId: string; amount: number }> = [];

  try {
    for (const line of input.lines) {
      const amount = roundMoney(line.amount);
      if (!(amount > 0)) {
        throw new Error("custody.errFundingPositive");
      }

      await decrementCustodyAllocation(
        supabase,
        user.id,
        line.custodyId,
        input.walletId,
        amount,
      );
      applied.push({ custodyId: line.custodyId, walletId: input.walletId, amount });

      await insertCustodyMovement(supabase, {
        userId: user.id,
        custodyId: line.custodyId,
        walletId: input.walletId,
        amount,
        kind: "spend",
        transactionId: input.expenseTransactionId,
        movementDate: date,
        note: input.note?.trim() || noteT("custody.noteFundExpense"),
      });

      await syncCustodyStatus(supabase, line.custodyId);
    }
  } catch (spendError) {
    for (const row of [...applied].reverse()) {
      try {
        await restoreCustodyAllocation(
          supabase,
          user.id,
          row.custodyId,
          row.walletId,
          row.amount,
        );
        await syncCustodyStatus(supabase, row.custodyId);
      } catch {
        // Best-effort restore; surface the original failure.
      }
    }

    if (applied.length > 0) {
      await supabase
        .from("custody_movements")
        .delete()
        .eq("transaction_id", input.expenseTransactionId)
        .eq("kind", "spend");
    }

    throw spendError;
  }
}
