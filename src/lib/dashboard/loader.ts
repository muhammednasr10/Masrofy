import { loadMonthPlanComparison } from "@/lib/plan/load-month-comparison";
import { summarizeInvestments } from "@/lib/investments/utils";
import { summarizeSavingsGoals } from "@/lib/savings/utils";
import { summarizeDebtHub, type DebtDirection } from "@/lib/debts/balance";
import type { Locale } from "@/i18n/config";
import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  Category,
  Debt,
  DebtPayment,
  DefaultCategory,
  Investment,
  PlanComparison,
  Profile,
  SavingsGoal,
  Transaction,
  Wallet,
} from "@/lib/types/database";
import { formatLocalDate, getMonthRange, normalizeMonthStartDay } from "@/lib/calendar";
import { summarizeTransactions } from "@/lib/utils/summary";
import { countCategoryLevels } from "@/lib/categories/hierarchy";
import { countMissingDefaultCategories } from "@/lib/categories/import-defaults";
import { getOperationalWallets, summarizePortfolioWealth } from "@/lib/wallets";
import { countWalletKinds, type WalletKindCounts } from "@/lib/wallets/kind-counts";
import { deleteBalanceAdjustmentTransactions } from "@/lib/wallets/set-current-balance";
import { loadBalanceTransactions } from "@/lib/transactions/wallet-nets";
import { TRANSACTION_LIST_HARD_LIMIT } from "@/lib/transactions/query-bounds";

export type DashboardData = {
  profile: Pick<Profile, "full_name" | "currency"> | null;
  currency: string;
  monthLabel: string;
  summary: ReturnType<typeof summarizeTransactions>;
  portfolio: ReturnType<typeof summarizePortfolioWealth>;
  investmentSummary: ReturnType<typeof summarizeInvestments>;
  savingsSummary: ReturnType<typeof summarizeSavingsGoals>;
  savingsGoals: SavingsGoal[];
  debtsSummary: ReturnType<typeof summarizeDebtHub>;
  planComparison: PlanComparison;
  acceptedFriends: number;
  dueRecurringCount: number;
  categoryCount: number;
  categoryLevelCounts: ReturnType<typeof countCategoryLevels>;
  suggestedCategoryCount: number;
  walletCount: number;
  walletKindCounts: WalletKindCounts;
  investmentCount: number;
  transactionCount: number;
  topCategory: ReturnType<typeof summarizeTransactions>["byCategory"][number] | undefined;
  monthTransactions: Transaction[];
};

function filterMonthTransactions(transactions: Transaction[] | null | undefined) {
  return ((transactions ?? []) as Transaction[]).filter(
    (transaction) => transaction.type !== "transfer" && transaction.type !== "custody",
  );
}

export async function loadDashboardData(
  supabase: SupabaseClient,
  userId: string | undefined,
  locale: Locale = "ar",
  referenceDate = new Date(),
): Promise<DashboardData> {
  const { data: profile } = await supabase
    .from("profiles")
    .select("currency, full_name, month_start_day")
    .maybeSingle();
  const monthStartDay = normalizeMonthStartDay(profile?.month_start_day);
  const month = getMonthRange(referenceDate, locale, monthStartDay);
  const today = new Date().toISOString().slice(0, 10);

  try {
    await deleteBalanceAdjustmentTransactions(supabase);
  } catch {
    // Non-fatal — balances still load; wallets page / balance save also purge.
  }

  const [
    { data: transactions },
    { data: wallets },
    allTransactions,
    { data: investments },
    { data: categoryRows },
    { data: friendships },
    { data: dueRecurringRows },
    { data: savingsGoalRows },
    { data: debtRows },
    { data: debtPaymentRows },
    { data: defaultCategoryRows },
    { data: allocationRows },
  ] = await Promise.all([
    supabase
      .from("transactions")
      .select("*, categories(name, icon, color), wallets(name, icon, color)")
      .gte("transaction_date", month.start)
      .lte("transaction_date", month.end)
      .limit(TRANSACTION_LIST_HARD_LIMIT),
    supabase.from("wallets").select("*").order("sort_order", { ascending: true }),
    loadBalanceTransactions(supabase),
    supabase.from("investments").select("*"),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    userId
      ? supabase
          .from("friendships")
          .select("id")
          .eq("status", "accepted")
          .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`)
      : Promise.resolve({ data: [] }),
    supabase
      .from("recurring_transactions")
      .select("id")
      .eq("is_active", true)
      .lte("next_due_date", today),
    supabase
      .from("savings_goals")
      .select("*")
      .eq("is_completed", false)
      .order("sort_order", { ascending: true }),
    supabase.from("debts").select("id, direction, principal"),
    supabase.from("debt_payments").select("debt_id, amount, paid_on"),
    supabase
      .from("default_categories")
      .select("name, parent_name, is_active")
      .eq("is_active", true),
    supabase.from("custody_wallet_balances").select("custody_id, wallet_id, amount_remaining"),
  ]);

  const currency = profile?.currency ?? "EGP";
  const monthTransactions = filterMonthTransactions(transactions);
  const categories = (categoryRows ?? []) as Category[];
  const typedWallets = (wallets ?? []) as Wallet[];
  const summary = summarizeTransactions(monthTransactions);
  const custodyAllocations = ((allocationRows ?? []) as Array<{
    custody_id: string;
    wallet_id: string;
    amount_remaining: number;
  }>).map((row) => ({
    custody_id: row.custody_id,
    wallet_id: row.wallet_id,
    amount_remaining: Number(row.amount_remaining),
  }));
  const portfolio = summarizePortfolioWealth(
    typedWallets,
    allTransactions as Transaction[],
    (investments ?? []) as Investment[],
    custodyAllocations,
  );
  const walletKindCounts = countWalletKinds(typedWallets);
  const categoryLevelCounts = countCategoryLevels(categories);
  const suggestedCategoryCount = countMissingDefaultCategories(
    (defaultCategoryRows ?? []) as Array<Pick<DefaultCategory, "name" | "parent_name" | "is_active">>,
    categories,
  );
  const investmentSummary = summarizeInvestments((investments ?? []) as Investment[]);
  const savingsGoals = (savingsGoalRows ?? []) as SavingsGoal[];
  const savingsSummary = summarizeSavingsGoals(savingsGoals);
  const debts = (debtRows ?? []) as Array<Pick<Debt, "id" | "direction" | "principal">>;
  const debtPayments = (debtPaymentRows ?? []) as Array<
    Pick<DebtPayment, "debt_id" | "amount" | "paid_on">
  >;
  const debtsSummary = summarizeDebtHub(
    debts.map((debt) => ({
      id: debt.id,
      direction: debt.direction as DebtDirection,
      principal: Number(debt.principal),
    })),
    debtPayments.map((payment) => ({
      debt_id: payment.debt_id,
      amount: Number(payment.amount),
      paid_on: payment.paid_on,
    })),
    formatLocalDate(referenceDate),
  );
  const planComparison = await loadMonthPlanComparison(
    supabase,
    month.start,
    categories,
    monthTransactions,
    monthStartDay,
    referenceDate,
    locale,
  );

  return {
    profile: profile as Pick<Profile, "full_name" | "currency"> | null,
    currency,
    monthLabel: month.label,
    summary,
    portfolio,
    investmentSummary,
    savingsSummary,
    savingsGoals,
    debtsSummary,
    planComparison,
    acceptedFriends: friendships?.length ?? 0,
    dueRecurringCount: dueRecurringRows?.length ?? 0,
    categoryCount: categories.length,
    categoryLevelCounts,
    suggestedCategoryCount,
    walletCount: getOperationalWallets(typedWallets).length,
    walletKindCounts,
    investmentCount: investments?.length ?? 0,
    transactionCount: monthTransactions.length,
    topCategory: summary.byCategory[0],
    monthTransactions,
  };
}
