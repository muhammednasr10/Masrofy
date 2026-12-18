import type { SupabaseClient } from "@supabase/supabase-js";
import {
  getCustodyRemaining,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import { custodyTodayKey } from "@/lib/custody/form-state";
import type { CustodyMovementKind } from "@/lib/types/database";
import { roundMoney } from "@/lib/utils/money";

export function custodyCommandTodayKey() {
  return custodyTodayKey();
}

export function custodyMigrationHint(error: { code?: string; message: string }) {
  if (error.code === "42P01" || error.message.includes("public.custodies")) {
    return "جدول الأمانات لسه مش موجود. نفّذ ملف 047_wallet_custody.sql في محرر SQL.";
  }

  if (
    error.message.includes("custody") &&
    (error.message.includes("invalid input value for enum") ||
      error.message.includes("transaction_type"))
  ) {
    return "نوع حركة الأمانة غير مفعّل. نفّذ ملف 047_wallet_custody.sql في محرر SQL.";
  }

  return null;
}

export async function loadCustodyAllocations(
  supabase: SupabaseClient,
  custodyId?: string,
): Promise<CustodyAllocation[]> {
  let query = supabase
    .from("custody_wallet_balances")
    .select("custody_id, wallet_id, amount_remaining");

  if (custodyId) {
    query = query.eq("custody_id", custodyId);
  }

  const { data, error } = await query;

  if (error) {
    throw new Error(custodyMigrationHint(error) ?? error.message);
  }

  return (data ?? []).map((row) => ({
    custody_id: row.custody_id as string,
    wallet_id: row.wallet_id as string,
    amount_remaining: Number(row.amount_remaining),
  }));
}

export async function upsertCustodyAllocation(
  supabase: SupabaseClient,
  userId: string,
  custodyId: string,
  walletId: string,
  amountRemaining: number,
) {
  const amount = roundMoney(amountRemaining);

  if (!(amount > 0)) {
    const { error } = await supabase
      .from("custody_wallet_balances")
      .delete()
      .eq("custody_id", custodyId)
      .eq("wallet_id", walletId);

    if (error) {
      throw new Error(custodyMigrationHint(error) ?? error.message);
    }

    return;
  }

  const { data: existing, error: existingError } = await supabase
    .from("custody_wallet_balances")
    .select("id")
    .eq("custody_id", custodyId)
    .eq("wallet_id", walletId)
    .maybeSingle();

  if (existingError) {
    throw new Error(custodyMigrationHint(existingError) ?? existingError.message);
  }

  if (existing?.id) {
    const { error } = await supabase
      .from("custody_wallet_balances")
      .update({ amount_remaining: amount, updated_at: new Date().toISOString() })
      .eq("id", existing.id);

    if (error) {
      throw new Error(custodyMigrationHint(error) ?? error.message);
    }

    return;
  }

  const { error } = await supabase.from("custody_wallet_balances").insert({
    user_id: userId,
    custody_id: custodyId,
    wallet_id: walletId,
    amount_remaining: amount,
  });

  if (error) {
    throw new Error(custodyMigrationHint(error) ?? error.message);
  }
}

export async function insertCustodyMovement(
  supabase: SupabaseClient,
  input: {
    userId: string;
    custodyId: string;
    walletId: string;
    relatedWalletId?: string | null;
    amount: number;
    kind: CustodyMovementKind;
    transactionId?: string | null;
    movementDate: string;
    note?: string | null;
  },
) {
  const { error } = await supabase.from("custody_movements").insert({
    user_id: input.userId,
    custody_id: input.custodyId,
    wallet_id: input.walletId,
    related_wallet_id: input.relatedWalletId ?? null,
    amount: input.amount,
    kind: input.kind,
    transaction_id: input.transactionId ?? null,
    movement_date: input.movementDate,
    note: input.note?.trim() || null,
  });

  if (error) {
    throw new Error(custodyMigrationHint(error) ?? error.message);
  }
}

export async function insertCustodyCashTransaction(
  supabase: SupabaseClient,
  input: {
    userId: string;
    walletId: string;
    amount: number;
    role: "in" | "out";
    note: string;
    transactionDate: string;
  },
) {
  const { data, error } = await supabase
    .from("transactions")
    .insert({
      user_id: input.userId,
      wallet_id: input.walletId,
      category_id: null,
      amount: input.amount,
      type: "custody",
      transfer_role: input.role,
      note: input.note,
      transaction_date: input.transactionDate,
    })
    .select("id")
    .single();

  if (error || !data) {
    throw new Error(
      custodyMigrationHint(error ?? { message: "" }) ??
        error?.message ??
        "تعذر تسجيل حركة الأمانة.",
    );
  }

  return data.id as string;
}

export async function syncCustodyStatus(supabase: SupabaseClient, custodyId: string) {
  const allocations = await loadCustodyAllocations(supabase, custodyId);
  const remaining = getCustodyRemaining(custodyId, allocations);
  const status = remaining > 0 ? "open" : "closed";
  const { error } = await supabase.from("custodies").update({ status }).eq("id", custodyId);

  if (error) {
    throw new Error(custodyMigrationHint(error) ?? error.message);
  }

  return status;
}
