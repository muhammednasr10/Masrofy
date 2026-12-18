import {
  categoryPlansFromTemplateItems,
} from "@/lib/plan/annual";
import {
  resolveMonthDraftValues,
  type MonthDraftValues,
} from "@/lib/plan/month-drafts";
import { categoryPlansFromItems, emptyCategoryPlans } from "@/lib/plan/summary";
import type {
  AnnualPlanTemplate,
  AnnualPlanTemplateItem,
  Category,
  MonthlyPlan,
  PlanItem,
} from "@/lib/types/database";

export type LoadedMonthDraftState = {
  plan: MonthlyPlan | null;
  planItems: PlanItem[];
  planError: string | null;
  draft: MonthDraftValues;
};

/**
 * Resolve the month editor draft after a plan-page load bundle arrives.
 * Preserves null vs [] monthItems semantics for horizon merge.
 */
export function resolveLoadedMonthDraftState({
  categories,
  plan,
  planItems,
  planError,
  annualTemplate,
  annualTemplateItems,
  horizonUsesHorizon,
  horizonPlannedIncome,
  horizonPlannedByCategory,
}: {
  categories: Category[];
  plan: MonthlyPlan | null;
  planItems: PlanItem[];
  planError: string | null;
  annualTemplate: AnnualPlanTemplate | null;
  annualTemplateItems: AnnualPlanTemplateItem[];
  horizonUsesHorizon: boolean;
  horizonPlannedIncome: number;
  horizonPlannedByCategory: Map<string, number>;
}): LoadedMonthDraftState {
  const resolve = (
    income: string,
    plans: Record<string, string>,
    notes: string,
    monthItems: PlanItem[] | null,
  ) =>
    resolveMonthDraftValues({
      categories,
      income,
      plans,
      notes,
      monthItems,
      horizonUsesHorizon,
      horizonPlannedIncome,
      horizonPlannedByCategory,
    });

  if (planError && !plan) {
    return {
      plan: null,
      planItems: [],
      planError,
      draft: resolve("", emptyCategoryPlans(categories), "", null),
    };
  }

  if (!plan) {
    if (annualTemplate) {
      return {
        plan: null,
        planItems: [],
        planError: null,
        draft: resolve(
          String(annualTemplate.planned_income),
          categoryPlansFromTemplateItems(categories, annualTemplateItems),
          annualTemplate.notes ?? "",
          null,
        ),
      };
    }

    return {
      plan: null,
      planItems: [],
      planError: null,
      draft: resolve("", emptyCategoryPlans(categories), "", null),
    };
  }

  const savedIncome = String(plan.planned_income);
  const savedNotes = plan.notes ?? "";

  if (planError) {
    return {
      plan,
      planItems: [],
      planError,
      draft: resolve(savedIncome, emptyCategoryPlans(categories), savedNotes, []),
    };
  }

  return {
    plan,
    planItems,
    planError: null,
    draft: resolve(
      savedIncome,
      categoryPlansFromItems(categories, planItems),
      savedNotes,
      planItems,
    ),
  };
}
