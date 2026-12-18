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

/**
 * Reduce custody claims after a normal expense removed the cash from the wallet.
 * Does NOT insert another cash transaction — the expense already did that.
 * Prefers atomic RPC from migration 058 when available.
 */
export async function spendCustodyTowardExpense(
  supabase: SupabaseClient,
  input: SpendCustodyTowardExpenseInput,
) {
  const user = await requireAuthenticatedUser(supabase);
  const date = input.movementDate || custodyCommandTodayKey();

  if (!input.lines.length) {
    return;
  }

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
}
