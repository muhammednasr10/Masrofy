import type { DefaultCategory } from "@/lib/types/database";
import { ONBOARDING_CATEGORY_PRESETS } from "@/lib/onboarding/presets";

export function fallbackDefaultCategories(): Array<
  Pick<
    DefaultCategory,
    "name" | "icon" | "color" | "parent_name" | "flow" | "sort_order" | "special_key"
  >
> {
  return ONBOARDING_CATEGORY_PRESETS.map((category, index) => ({
    ...category,
    parent_name: null,
    flow: "expense" as const,
    sort_order: index + 1,
    special_key:
      category.name === "سلفة"
        ? "loan"
        : category.name === "رد السلفة"
          ? "loan_repay"
          : category.name === "أمانة"
            ? "custody"
            : category.name === "رد الأمانة"
              ? "custody_return"
              : null,
  }));
}

export function rootCatalogCategories<T extends { parent_name?: string | null }>(categories: T[]) {
  return categories.filter((category) => !category.parent_name);
}

export function childCatalogCategories<T extends { parent_name?: string | null; name: string }>(
  categories: T[],
  parentName: string,
) {
  return categories.filter((category) => category.parent_name === parentName);
}
