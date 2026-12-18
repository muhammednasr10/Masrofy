import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BALANCE_TRANSACTION_COLUMNS,
  TRANSACTION_LIST_HARD_LIMIT,
} from "@/lib/transactions/query-bounds";
import type {
  AnnualPlanTemplate,
  AnnualPlanTemplateItem,
  Category,
  HorizonPlan,
  HorizonPlanItem,
  Investment,
  MonthlyPlan,
  PlanItem,
  Transaction,
  Wallet,
} from "@/lib/types/database";

export type PlanPageLoadBundle = {
  currency: string;
  monthStartDay: number | null;
  categories: Category[];
  transactions: Transaction[];
  transactionsBeforeMonth: Transaction[];
  wallets: Wallet[];
  investments: Investment[];
  annualTemplate: AnnualPlanTemplate | null;
  annualTemplateItems: AnnualPlanTemplateItem[];
  horizonPlan: HorizonPlan | null;
  horizonItems: HorizonPlanItem[];
  plan: MonthlyPlan | null;
  planItems: PlanItem[];
  planError: string | null;
};

export async function loadPlanPageData(
  supabase: SupabaseClient,
  params: { monthStart: string; monthEnd: string; planYear: number },
): Promise<PlanPageLoadBundle> {
  const [
    { data: profile },
    { data: categoryRows },
    { data: transactionRows },
    { data: priorTransactionRows },
    { data: walletRows },
    { data: investmentRows },
    { data: annualRow },
    { data: horizonRow },
  ] = await Promise.all([
    supabase.from("profiles").select("currency, month_start_day").maybeSingle(),
    supabase.from("categories").select("*").order("sort_order", { ascending: true }),
    supabase
      .from("transactions")
      .select("*, categories(name, icon, color)")
      .gte("transaction_date", params.monthStart)
      .lte("transaction_date", params.monthEnd)
      .order("transaction_date", { ascending: false })
      .limit(TRANSACTION_LIST_HARD_LIMIT),
    supabase
      .from("transactions")
      .select(BALANCE_TRANSACTION_COLUMNS)
      .lt("transaction_date", params.monthStart),
    supabase.from("wallets").select("*"),
    supabase.from("investments").select("*"),
    supabase
      .from("annual_plan_templates")
      .select("*")
      .eq("plan_year", params.planYear)
      .maybeSingle(),
    supabase.from("horizon_plans").select("*").maybeSingle(),
  ]);

  const categories = (categoryRows ?? []) as Category[];
  const annualTemplate = (annualRow as AnnualPlanTemplate | null) ?? null;
  const horizonPlan = (horizonRow as HorizonPlan | null) ?? null;
  let annualTemplateItems: AnnualPlanTemplateItem[] = [];
  let horizonItems: HorizonPlanItem[] = [];

  if (annualTemplate) {
    const { data: annualItemRows, error: annualItemsError } = await supabase
      .from("annual_plan_template_items")
      .select("*")
      .eq("template_id", annualTemplate.id)
      .order("sort_order", { ascending: true });

    if (annualItemsError) {
      return {
        currency: profile?.currency ?? "EGP",
        monthStartDay: profile?.month_start_day ?? null,
        categories,
        transactions: (transactionRows ?? []) as Transaction[],
        transactionsBeforeMonth: (priorTransactionRows ?? []) as Transaction[],
        wallets: (walletRows ?? []) as Wallet[],
        investments: (investmentRows ?? []) as Investment[],
        annualTemplate,
        annualTemplateItems: [],
        horizonPlan,
        horizonItems: [],
        plan: null,
        planItems: [],
        planError: annualItemsError.message,
      };
    }

    annualTemplateItems = (annualItemRows ?? []) as AnnualPlanTemplateItem[];
  }

  if (horizonPlan) {
    const { data: horizonItemRows, error: horizonItemsError } = await supabase
      .from("horizon_plan_items")
      .select("*")
      .eq("plan_id", horizonPlan.id)
      .order("sort_order", { ascending: true });

    if (horizonItemsError) {
      return {
        currency: profile?.currency ?? "EGP",
        monthStartDay: profile?.month_start_day ?? null,
        categories,
        transactions: (transactionRows ?? []) as Transaction[],
        transactionsBeforeMonth: (priorTransactionRows ?? []) as Transaction[],
        wallets: (walletRows ?? []) as Wallet[],
        investments: (investmentRows ?? []) as Investment[],
        annualTemplate,
        annualTemplateItems,
        horizonPlan,
        horizonItems: [],
        plan: null,
        planItems: [],
        planError: horizonItemsError.message,
      };
    }

    horizonItems = (horizonItemRows ?? []) as HorizonPlanItem[];
  }

  const { data: planRow, error: planError } = await supabase
    .from("monthly_plans")
    .select("*")
    .eq("plan_month", params.monthStart)
    .maybeSingle();

  if (planError) {
    return {
      currency: profile?.currency ?? "EGP",
      monthStartDay: profile?.month_start_day ?? null,
      categories,
      transactions: (transactionRows ?? []) as Transaction[],
      transactionsBeforeMonth: (priorTransactionRows ?? []) as Transaction[],
      wallets: (walletRows ?? []) as Wallet[],
      investments: (investmentRows ?? []) as Investment[],
      annualTemplate,
      annualTemplateItems,
      horizonPlan,
      horizonItems,
      plan: null,
      planItems: [],
      planError: planError.message,
    };
  }

  const plan = (planRow as MonthlyPlan | null) ?? null;
  let planItems: PlanItem[] = [];
  let itemsErrorMessage: string | null = null;

  if (plan) {
    const { data: itemRows, error: itemsError } = await supabase
      .from("plan_items")
      .select("*, categories(name, icon, color)")
      .eq("plan_id", plan.id)
      .order("sort_order", { ascending: true });

    if (itemsError) {
      itemsErrorMessage = itemsError.message;
    } else {
      planItems = (itemRows ?? []) as PlanItem[];
    }
  }

  return {
    currency: profile?.currency ?? "EGP",
    monthStartDay: profile?.month_start_day ?? null,
    categories,
    transactions: (transactionRows ?? []) as Transaction[],
    transactionsBeforeMonth: (priorTransactionRows ?? []) as Transaction[],
    wallets: (walletRows ?? []) as Wallet[],
    investments: (investmentRows ?? []) as Investment[],
    annualTemplate,
    annualTemplateItems,
    horizonPlan,
    horizonItems,
    plan,
    planItems,
    planError: itemsErrorMessage,
  };
}
