import { listWalletCustodyDeficits, type WalletCustodyDeficit } from "@/lib/custody/deficit";
import type { CustodyAllocation } from "@/lib/custody/balance";
import { loadMonthPlanComparison } from "@/lib/plan/load-month-comparison";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Category,
  Investment,
  PlanComparison,
  RecurringTransaction,
  Transaction,
  Wallet,
  WalletReconciliation,
} from "@/lib/types/database";
import type { Locale } from "@/i18n/config";
import { getMonthRange, normalizeMonthStartDay } from "@/lib/calendar";
import { loadBalanceTransactions } from "@/lib/transactions/wallet-nets";
import { TRANSACTION_LIST_HARD_LIMIT } from "@/lib/transactions/query-bounds";

export type AlertInputs = {
  profile: { currency?: string | null; locale?: string | null; is_admin?: boolean | null } | null;
  planComparison: PlanComparison;
  investments: Investment[];
  wallets: Wallet[];
  reconciliations: WalletReconciliation[];
  dueRecurrings: RecurringTransaction[];
  pendingCategorySuggestions: number;
  pendingAddonUnlockRequests: number;
  custodyDeficits: WalletCustodyDeficit[];
};

function filterMonthTransactions(transactions: Transaction[] | null | undefined) {
  return ((transactions ?? []) as Transaction[]).filter(
    (transaction) => transaction.type !== "transfer" && transaction.type !== "custody",
  );
}

export async function fetchAlertInputs(
  supabase: SupabaseClient,
  referenceDate = new Date(),
  locale: Locale = "ar",
): Promise<AlertInputs> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("currency, locale, month_start_day, is_admin")
    .maybeSingle();
  const monthStartDay = normalizeMonthStartDay(profile?.month_start_day);
  const month = getMonthRange(referenceDate, locale, monthStartDay);
  const today = new Date().toISOString().slice(0, 10);

  const [
    { data: transactions },
    allBalanceTransactions,
    { data: wallets },
    { data: investments },
    { data: categoryRows },
    { data: dueRecurringRows },
    { data: reconciliationRows },
    { data: allocationRows },
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select("*, categories(name, icon, color), wallets(name, icon, color)")
      .gte("transaction_date", month.start)
      .lte("transaction_date", month.end)
      .limit(TRANSACTION_LIST_HARD_LIMIT),
    loadBalanceTransactions(supabase),
    supabase.from("wallets").select("*").order("sort_order", { ascending: true }),
    supabase.from("investments").select("*"),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("recurring_transactions")
      .select("*, categories(name, icon, color), wallets(name, icon, color)")
      .eq("is_active", true)
      .lte("next_due_date", today)
      .order("next_due_date", { ascending: true }),
    supabase
      .from("wallet_reconciliations")
      .select("*, wallets(name, icon, color)")
      .order("reconciled_at", { ascending: false })
      .limit(50),
    supabase.from("custody_wallet_balances").select("custody_id, wallet_id, amount_remaining"),
  ]);

  const categories = (categoryRows ?? []) as Category[];
  const monthTransactions = filterMonthTransactions(transactions);
  const planComparison = await loadMonthPlanComparison(
    supabase,
    month.start,
    categories,
    monthTransactions,
    monthStartDay,
    referenceDate,
    locale,
  );

  let pendingCategorySuggestions = 0;
  let pendingAddonUnlockRequests = 0;

  if (profile?.is_admin) {
    const [{ count: suggestionCount }, { count: requestCount }] = await Promise.all([
      supabase
        .from("category_suggestions")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
      supabase
        .from("addon_unlock_requests")
        .select("id", { count: "exact", head: true })
        .eq("status", "pending"),
    ]);
    pendingCategorySuggestions = suggestionCount ?? 0;
    pendingAddonUnlockRequests = requestCount ?? 0;
  }

  const typedWallets = (wallets ?? []) as Wallet[];
  const allocations = ((allocationRows ?? []) as CustodyAllocation[]).map((row) => ({
    custody_id: row.custody_id,
    wallet_id: row.wallet_id,
    amount_remaining: Number(row.amount_remaining),
  }));
  const custodyDeficits = listWalletCustodyDeficits({
    wallets: typedWallets,
    transactions: allBalanceTransactions as Transaction[],
    allocations,
  });

  return {
    profile: profile ?? null,
    planComparison,
    investments: (investments ?? []) as Investment[],
    wallets: typedWallets,
    reconciliations: (reconciliationRows ?? []) as WalletReconciliation[],
    dueRecurrings: (dueRecurringRows ?? []) as RecurringTransaction[],
    pendingCategorySuggestions,
    pendingAddonUnlockRequests,
    custodyDeficits,
  };
}
