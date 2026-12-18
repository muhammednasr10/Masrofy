import type { SupabaseClient } from "@supabase/supabase-js";
import { getCustodyWalletRemaining } from "@/lib/custody/balance";
import {
  custodyCommandTodayKey,
  insertCustodyMovement,
  loadCustodyAllocations,
  syncCustodyStatus,
  upsertCustodyAllocation,
} from "@/lib/custody/commands-shared";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { roundMoney } from "@/lib/utils/money";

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
    throw new Error("مبلغ التعديل لازم يكون أكبر من صفر.");
  }

  const remaining = getCustodyWalletRemaining(
    input.custodyId,
    input.walletId,
    await loadCustodyAllocations(supabase, input.custodyId),
  );

  const next = input.reduce === false ? remaining + amount : remaining - amount;
  if (next < -0.001) {
    throw new Error("مبلغ التعديل أكبر من متبقي الأمانة على المحفظة دي.");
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
      (input.reduce === false ? "تعديل زيادة مطالبة أمانة" : "تعديل تخفيض مطالبة أمانة (عجز)"),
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

/**
 * Reduce custody claims after a normal expense removed the cash from the wallet.
 * Does NOT insert another cash transaction — the expense already did that.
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
      throw new Error("مبلغ التمويل من الأمانة لازم يكون أكبر من صفر.");
    }

    const remaining = getCustodyWalletRemaining(
      line.custodyId,
      input.walletId,
      await loadCustodyAllocations(supabase, line.custodyId),
    );

    if (amount > remaining + 0.001) {
      throw new Error("مبلغ التمويل أكبر من متبقي الأمانة على المحفظة دي.");
    }

    await upsertCustodyAllocation(
      supabase,
      user.id,
      line.custodyId,
      input.walletId,
      remaining - amount,
    );

    await insertCustodyMovement(supabase, {
      userId: user.id,
      custodyId: line.custodyId,
      walletId: input.walletId,
      amount,
      kind: "spend",
      transactionId: input.expenseTransactionId,
      movementDate: date,
      note: input.note?.trim() || "تمويل مصروف من أمانة",
    });

    await syncCustodyStatus(supabase, line.custodyId);
  }
}
