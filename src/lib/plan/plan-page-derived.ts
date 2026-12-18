import { buildPlanComparison } from "@/lib/plan";
import { buildEffectiveCategoryPlans } from "@/lib/plan/effective-category-plans";
import { buildHorizonMonthPlan } from "@/lib/plan/month-from-horizon";
import {
  buildMonthPlanOverrides,
  resolveEffectiveMonthPlan,
} from "@/lib/plan/month-overrides";
import { buildPlanPageWealthForecast } from "@/lib/plan/plan-page-forecast";
import type { HorizonLineDraft } from "@/lib/plan/horizon";
import type {
  AnnualPlanTemplate,
  AnnualPlanTemplateItem,
  Category,
  HorizonPlanItem,
  Investment,
  MonthlyPlan,
  PlanItem,
  Transaction,
  Wallet,
} from "@/lib/types/database";

type BuildPlanPageDerivedInput = {
  categories: Category[];
  horizonLines: Record<string, HorizonLineDraft>;
  horizonItems: HorizonPlanItem[];
  plan: MonthlyPlan | null;
  planItems: PlanItem[];
  transactions: Transaction[];
  transactionsBeforeMonth: Transaction[];
  wallets: Wallet[];
  investments: Investment[];
  annualTemplate: AnnualPlanTemplate | null;
  annualTemplateItems: AnnualPlanTemplateItem[];
  categoryPlans: Record<string, string>;
  monthStart: string;
  monthEnd: string;
  monthStartDay: number;
  planMonthKey: string;
  planYear: number;
  referenceDate: Date;
  locale: "ar" | "en";
};

export function buildPlanPageDerived(input: BuildPlanPageDerivedInput) {
  const resolved = resolveEffectiveMonthPlan(
    input.categories,
    input.horizonLines,
    input.monthStart,
    input.monthEnd,
    input.plan,
    input.planItems,
  );

  const comparison = buildPlanComparison({
    categories: input.categories,
    plan: resolved.plan,
    planItems: resolved.planItems,
    transactions: input.transactions,
    referenceDate: input.referenceDate,
    monthStartDay: input.monthStartDay,
    locale: input.locale,
  });

  const monthOverrides = buildMonthPlanOverrides(
    input.categories,
    input.horizonLines,
    input.monthStart,
    input.monthEnd,
    input.plan,
    input.planItems,
  );

  const horizonMonthLive = buildHorizonMonthPlan(
    input.categories,
    input.horizonLines,
    input.monthStart,
    input.monthEnd,
  );

  const effectiveCategoryPlans = buildEffectiveCategoryPlans(
    input.categories,
    input.categoryPlans,
    horizonMonthLive,
    input.planItems,
  );

  const wealthForecast = buildPlanPageWealthForecast({
    categories: input.categories,
    comparison,
    horizonItems: input.horizonItems,
    annualTemplate: input.annualTemplate,
    annualTemplateItems: input.annualTemplateItems,
    wallets: input.wallets,
    transactionsBeforeMonth: input.transactionsBeforeMonth,
    investments: input.investments,
    monthStart: input.monthStart,
    monthStartDay: input.monthStartDay,
    planMonthKey: input.planMonthKey,
    planYear: input.planYear,
  });

  return {
    comparison,
    monthOverrides,
    horizonMonthLive,
    effectiveCategoryPlans,
    wealthForecast,
  };
}
