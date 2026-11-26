import { isIncomeCategory } from "@/lib/categories/flow";
import {
  buildHorizonMonthPlan,
  horizonMonthPlanRecords,
} from "@/lib/plan/month-from-horizon";
import { rollCategoryPlansToParents } from "@/lib/plan/summary";
import type { HorizonLineDraft } from "@/lib/plan/horizon";
import type { Category, MonthlyPlan, PlanItem } from "@/lib/types/database";

export type MonthAmountOverride = {
  baseline: number;
  amount: number;
};

export type MonthPlanOverrides = {
  hasMonthPlan: boolean;
  hasDifferences: boolean;
  income: MonthAmountOverride | null;
  byCategory: Record<string, MonthAmountOverride>;
};

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

function amountsDiffer(left: number, right: number) {
  return Math.abs(roundMoney(left) - roundMoney(right)) >= 0.01;
}

/** خطة الشهر بتعدّل الفئات المتسجلة فيها بس؛ الباقي يفضل من وضع الخطة. */
export function mergeHorizonCategoryAmounts(
  horizonByCategory: Map<string, number>,
  monthlyPlanItems: PlanItem[],
) {
  const merged = new Map(horizonByCategory);

  for (const item of monthlyPlanItems) {
    merged.set(item.category_id, Number(item.planned_amount) || 0);
  }

  return merged;
}

export function resolveEffectiveMonthPlan(
  categories: Category[],
  horizonLines: Record<string, HorizonLineDraft>,
  monthStart: string,
  monthEnd: string,
  monthlyPlan: MonthlyPlan | null,
  monthlyPlanItems: PlanItem[],
) {
  const horizonMonth = buildHorizonMonthPlan(categories, horizonLines, monthStart, monthEnd);

  if (monthlyPlan && horizonMonth.usesHorizon) {
    const mergedByCategory = mergeHorizonCategoryAmounts(
      horizonMonth.plannedByCategory,
      monthlyPlanItems,
    );
    const plannedIncome = Number(monthlyPlan.planned_income) || 0;
    const records = horizonMonthPlanRecords(plannedIncome, mergedByCategory, monthStart);

    return {
      plan: {
        ...monthlyPlan,
        planned_income: plannedIncome,
      },
      planItems: records.planItems,
      source: "month" as const,
      horizonMonth,
    };
  }

  if (monthlyPlan) {
    return {
      plan: monthlyPlan,
      planItems: monthlyPlanItems,
      source: "month" as const,
      horizonMonth,
    };
  }

  if (horizonMonth.usesHorizon) {
    if (!horizonMonth.hasAmount) {
      return {
        plan: null,
        planItems: [] as PlanItem[],
        source: "horizon" as const,
        horizonMonth,
      };
    }

    const records = horizonMonthPlanRecords(
      horizonMonth.plannedIncome,
      horizonMonth.plannedByCategory,
      monthStart,
    );

    return {
      plan: records.plan,
      planItems: records.planItems,
      source: "horizon" as const,
      horizonMonth,
    };
  }

  return {
    plan: null as MonthlyPlan | null,
    planItems: [] as PlanItem[],
    source: "none" as const,
    horizonMonth,
  };
}

export function buildMonthPlanOverrides(
  categories: Category[],
  horizonLines: Record<string, HorizonLineDraft>,
  monthStart: string,
  monthEnd: string,
  monthlyPlan: MonthlyPlan | null,
  monthlyPlanItems: PlanItem[],
): MonthPlanOverrides {
  const horizonMonth = buildHorizonMonthPlan(categories, horizonLines, monthStart, monthEnd);

  if (!monthlyPlan) {
    return {
      hasMonthPlan: false,
      hasDifferences: false,
      income: null,
      byCategory: {},
    };
  }

  const baselinePlans = rollCategoryPlansToParents(categories, horizonMonth.plannedByCategory);
  const mergedByCategory = mergeHorizonCategoryAmounts(
    horizonMonth.plannedByCategory,
    monthlyPlanItems,
  );
  const mergedPlans = rollCategoryPlansToParents(categories, mergedByCategory);
  const byCategory: Record<string, MonthAmountOverride> = {};

  for (const category of categories) {
    if (isIncomeCategory(category)) {
      continue;
    }

    const baseline = Number(baselinePlans[category.id] || 0);
    const amount = Number(mergedPlans[category.id] || 0);

    if (amountsDiffer(baseline, amount)) {
      byCategory[category.id] = { baseline, amount };
    }
  }

  const incomeBaseline = horizonMonth.plannedIncome;
  const incomeAmount = Number(monthlyPlan.planned_income) || 0;
  const income = amountsDiffer(incomeBaseline, incomeAmount)
    ? { baseline: incomeBaseline, amount: incomeAmount }
    : null;

  return {
    hasMonthPlan: true,
    hasDifferences: Boolean(income) || Object.keys(byCategory).length > 0,
    income,
    byCategory,
  };
}
