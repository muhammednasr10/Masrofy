import type { SupabaseClient } from "@supabase/supabase-js";
import { getMonthStartFromPlanMonthKey } from "@/lib/calendar";
import { loadBalanceTransactions } from "@/lib/transactions/wallet-nets";
import { TRANSACTION_LIST_HARD_LIMIT } from "@/lib/transactions/query-bounds";
import type {
  Category,
  Investment,
  InvestmentProfitEntry,
  MonthlyPlan,
  PlanItem,
  Transaction,
  Wallet,
  WalletReconciliation,
} from "@/lib/types/database";

export type ReportsPageLoadBundle = {
  currency: string;
  monthStartDay: number | null;
  categories: Category[];
  wallets: Wallet[];
  investments: Investment[];
  profitEntries: InvestmentProfitEntry[];
  yearTransactions: Transaction[];
  allTransactions: Transaction[];
  reconciliations: WalletReconciliation[];
  plan: MonthlyPlan | null;
  planItems: PlanItem[];
  planError: string | null;
};

export async function loadReportsPageData(
  supabase: SupabaseClient,
  params: { planYear: number; planMonthKey: string; monthStartDay: number },
): Promise<ReportsPageLoadBundle> {
  const yearStart = `${params.planYear}-01-01`;
  const yearEnd = `${params.planYear}-12-31`;

  const [
    { data: profile },
    { data: categoryRows },
    { data: walletRows },
    { data: investmentRows },
    { data: profitEntryRows },
    { data: yearTransactionRows },
    balanceTransactionRows,
    { data: reconciliationRows },
    { data: planRow, error: planError },
  ] = await Promise.all([
    supabase.from("profiles").select("currency, month_start_day").maybeSingle(),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase.from("wallets").select("*").order("sort_order", { ascending: true }),
    supabase.from("investments").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("investment_profit_entries")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase
      .from("transactions")
      .select("*, categories(name, icon, color), wallets(name, icon, color)")
      .gte("transaction_date", yearStart)
      .lte("transaction_date", yearEnd)
      .order("transaction_date", { ascending: false })
      .limit(TRANSACTION_LIST_HARD_LIMIT),
    loadBalanceTransactions(supabase),
    supabase
      .from("wallet_reconciliations")
      .select("*, wallets(name, icon, color)")
      .order("reconciled_at", { ascending: false })
      .limit(50),
    supabase
      .from("monthly_plans")
      .select("*")
      .eq("plan_month", getMonthStartFromPlanMonthKey(params.planMonthKey, params.monthStartDay))
      .maybeSingle(),
  ]);

  const plan = (planRow as MonthlyPlan | null) ?? null;
  let planItems: PlanItem[] = [];
  let resolvedPlanError = planError?.message ?? null;

  if (plan) {
    const { data: planItemRows, error: planItemsError } = await supabase
      .from("plan_items")
      .select("*")
      .eq("plan_id", plan.id)
      .order("sort_order", { ascending: true });

    if (planItemsError) {
      resolvedPlanError = planItemsError.message;
      planItems = [];
    } else {
      planItems = (planItemRows ?? []) as PlanItem[];
    }
  }

  return {
    currency: profile?.currency ?? "EGP",
    monthStartDay: profile?.month_start_day ?? null,
    categories: (categoryRows ?? []) as Category[],
    wallets: (walletRows ?? []) as Wallet[],
    investments: (investmentRows ?? []) as Investment[],
    profitEntries: (profitEntryRows ?? []) as InvestmentProfitEntry[],
    yearTransactions: (yearTransactionRows ?? []) as Transaction[],
    allTransactions: balanceTransactionRows as Transaction[],
    reconciliations: (reconciliationRows ?? []) as WalletReconciliation[],
    plan,
    planItems,
    planError: resolvedPlanError,
  };
}
