import type { SupabaseClient } from "@supabase/supabase-js";
import { applyPlanDueToDebt } from "@/lib/debts/commands";
import { isBrowserOnline } from "@/lib/offline/sync-engine";
import type { DuePlanLine } from "@/lib/plan/expected-day";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { translatorForLocale } from "@/lib/i18n/locale-translator";

const noteT = translatorForLocale("ar");

export async function recordPlanDueTransaction(supabase: SupabaseClient, line: DuePlanLine) {
  // Debt linkage and wallet side-effects are online-only; queueing a bare insert
  // would leave debt_payments missing after sync.
  if (!isBrowserOnline()) {
    throw new Error("plan.errNeedsOnline");
  }

  const user = await requireAuthenticatedUser(supabase);
  const [{ data: wallets, error: walletError }, { data: profile }] = await Promise.all([
    supabase.from("wallets").select("id, is_default"),
    supabase.from("profiles").select("default_wallet_id").maybeSingle(),
  ]);

  if (walletError) {
    throw new Error(walletError.message);
  }

  const walletId =
    line.walletId ??
    profile?.default_wallet_id ??
    wallets?.find((wallet) => wallet.is_default)?.id ??
    wallets?.[0]?.id;

  if (!walletId) {
    throw new Error("plan.errNoWallet");
  }

  const { data: existing, error: existingError } = await supabase
    .from("transactions")
    .select("id, amount")
    .eq("category_id", line.categoryId)
    .eq("type", line.flow)
    .eq("transaction_date", line.dueDate)
    .limit(5);

  if (existingError) {
    throw new Error(existingError.message);
  }

  // Only reuse a prior row when amount matches — otherwise debt could be linked
  // to a smaller/different cash movement.
  const matchingExisting = (existing ?? []).find(
    (row) => Math.abs(Number(row.amount) - Number(line.amount)) <= 0.001,
  );

  const payload = {
    wallet_id: walletId,
    category_id: line.categoryId,
    amount: line.amount,
    type: line.flow,
    note: noteT("plan.noteFromPlan"),
    transaction_date: line.dueDate,
  };

  let transactionId = matchingExisting?.id ?? null;

  if (!transactionId) {
    const { data: inserted, error } = await supabase
      .from("transactions")
      .insert({
        user_id: user.id,
        ...payload,
      })
      .select("id")
      .single();

    if (error || !inserted) {
      throw new Error(error?.message ?? "plan.errRecordDue");
    }

    transactionId = inserted.id;
  }

  if (line.flow === "income" || line.flow === "expense") {
    await applyPlanDueToDebt(supabase, {
      categoryId: line.categoryId,
      amount: line.amount,
      paidOn: line.dueDate,
      transactionId,
      flow: line.flow,
    });
  }
}
