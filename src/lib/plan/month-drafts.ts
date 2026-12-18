import { emptyCategoryPlans, rollCategoryPlansToParents } from "@/lib/plan";
import { mergeHorizonCategoryAmounts } from "@/lib/plan/month-overrides";
import type { Category, PlanItem } from "@/lib/types/database";

export type MonthDraftValues = {
  income: string;
  plans: Record<string, string>;
  notes: string;
};

export function plansFromHorizonAmounts(
  categories: Category[],
  plannedByCategory: Map<string, number>,
) {
  const next = emptyCategoryPlans(categories);

  for (const [categoryId, amount] of plannedByCategory) {
    next[categoryId] = String(amount);
  }

  const rolled = rollCategoryPlansToParents(categories, plannedByCategory);

  for (const [categoryId, amount] of Object.entries(rolled)) {
    if (!plannedByCategory.has(categoryId)) {
      next[categoryId] = amount;
    }
  }

  return next;
}

export function resolveMonthDraftValues({
  categories,
  income,
  plans,
  notes,
  monthItems,
  horizonUsesHorizon,
  horizonPlannedIncome,
  horizonPlannedByCategory,
}: {
  categories: Category[];
  income: string;
  plans: Record<string, string>;
  notes: string;
  monthItems: PlanItem[] | null;
  horizonUsesHorizon: boolean;
  horizonPlannedIncome: number;
  horizonPlannedByCategory: Map<string, number>;
}): MonthDraftValues {
  if (monthItems && horizonUsesHorizon) {
    const merged = mergeHorizonCategoryAmounts(horizonPlannedByCategory, monthItems);
    return {
      income,
      plans: plansFromHorizonAmounts(categories, merged),
      notes,
    };
  }

  if (monthItems) {
    return { income, plans, notes };
  }

  if (horizonUsesHorizon) {
    return {
      income: horizonPlannedIncome > 0 ? String(horizonPlannedIncome) : "",
      plans: plansFromHorizonAmounts(categories, horizonPlannedByCategory),
      notes,
    };
  }

  return { income, plans, notes };
}
