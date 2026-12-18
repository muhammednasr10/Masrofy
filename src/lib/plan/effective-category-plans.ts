import { getCategoryDescendantIds, getParentCategories } from "@/lib/categories/hierarchy";
import { isExpenseCategory } from "@/lib/categories/flow";
import { emptyCategoryPlans, rollCategoryPlansToParents } from "@/lib/plan/summary";
import type { Category, PlanItem } from "@/lib/types/database";

type HorizonMonthLive = {
  usesHorizon: boolean;
  plannedByCategory: Map<string, number>;
};

/**
 * Merge typed month drafts with live horizon amounts and parent roll-ups.
 */
export function buildEffectiveCategoryPlans(
  categories: Category[],
  categoryPlans: Record<string, string>,
  horizonMonthLive: HorizonMonthLive,
  planItems: PlanItem[],
): Record<string, string> {
  if (!horizonMonthLive.usesHorizon) {
    return categoryPlans;
  }

  const next = emptyCategoryPlans(categories);

  for (const [categoryId, amount] of horizonMonthLive.plannedByCategory) {
    next[categoryId] = amount > 0 ? String(amount) : "0";
  }

  const parentBaseline = rollCategoryPlansToParents(
    categories,
    horizonMonthLive.plannedByCategory,
  );

  for (const [categoryId, amount] of Object.entries(parentBaseline)) {
    if (!next[categoryId]) {
      next[categoryId] = amount;
    }
  }

  const explicitById = new Map(
    planItems.map((item) => [item.category_id, Number(item.planned_amount) || 0]),
  );

  for (const [categoryId, value] of Object.entries(categoryPlans)) {
    if (explicitById.has(categoryId)) {
      if (value !== "") {
        next[categoryId] = value;
      } else {
        next[categoryId] = String(explicitById.get(categoryId) ?? 0);
      }
      continue;
    }

    if (value !== "" && value !== (next[categoryId] ?? "")) {
      next[categoryId] = value;
    }
  }

  for (const parent of getParentCategories(categories)) {
    if (!isExpenseCategory(parent)) {
      continue;
    }

    const descendantIds = [...getCategoryDescendantIds(parent.id, categories)];

    if (descendantIds.length === 0) {
      continue;
    }

    if (horizonMonthLive.plannedByCategory.has(parent.id)) {
      continue;
    }

    const childTotal = descendantIds.reduce(
      (total, categoryId) => total + (Number(next[categoryId]) || 0),
      0,
    );
    next[parent.id] = childTotal > 0 ? String(childTotal) : "0";
  }

  return next;
}
