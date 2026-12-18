import type { Locale } from "@/i18n/config";
import { compareWithTrailingNamesLast } from "@/lib/categories/display-order";
import {
  getCategoryDescendantIds,
  getDirectChildCategories,
} from "@/lib/categories/hierarchy";
import { translatorForLocale } from "@/lib/i18n/locale-translator";
import type { Category, PlanComparisonChildRow } from "@/lib/types/database";

function sumCategoryAmounts(categoryIds: string[], amounts: Map<string, number>) {
  return categoryIds.reduce((total, categoryId) => total + (amounts.get(categoryId) ?? 0), 0);
}

export function buildComparisonChildren(
  parent: Category,
  categories: Category[],
  plannedByCategory: Map<string, number>,
  actualByCategory: Map<string, number>,
  locale: Locale = "ar",
): PlanComparisonChildRow[] {
  const t = translatorForLocale(locale);
  const children = getDirectChildCategories(parent.id, categories)
    .map((category) => {
      const categoryIds = [category.id, ...getCategoryDescendantIds(category.id, categories)];
      const planned = sumCategoryAmounts(categoryIds, plannedByCategory);
      const actual = sumCategoryAmounts(categoryIds, actualByCategory);
      const listedInPlan = categoryIds.some((categoryId) => plannedByCategory.has(categoryId));

      return {
        categoryId: category.id,
        name: category.name,
        icon: category.icon,
        planned,
        actual,
        listedInPlan,
      };
    })
    .filter((row) => row.planned > 0 || row.actual > 0 || row.listedInPlan)
    .map(({ listedInPlan: _listedInPlan, ...row }) => row)
    .sort((left, right) =>
      compareWithTrailingNamesLast(
        left.name,
        right.name,
        right.actual - left.actual || right.planned - left.planned,
      ),
    );

  const directActual = actualByCategory.get(parent.id) ?? 0;

  if (directActual > 0 && children.length > 0) {
    children.unshift({
      categoryId: `${parent.id}:direct`,
      name: t("plan.directOnCategory"),
      icon: parent.icon,
      planned: 0,
      actual: directActual,
    });
  }

  return children;
}
