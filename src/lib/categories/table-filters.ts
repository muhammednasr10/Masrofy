import { getCategoryFlow } from "@/lib/categories/flow";
import { getDirectChildCategories } from "@/lib/categories/hierarchy";
import type { Category } from "@/lib/types/database";

export type CategoryTableFilters = {
  nameQuery: string;
  flowFilter: "" | "income" | "expense";
  kindFilter: "" | "root" | "sub";
  subsFilter: "" | "with" | "without";
};

export function categoryMatchesTableFilters(
  category: Category,
  categories: Category[],
  filters: CategoryTableFilters,
): boolean {
  const isIncome = getCategoryFlow(category) === "income";
  const isRoot = !category.parent_category_id;
  const directCount = getDirectChildCategories(category.id, categories).length;
  const name = category.name.trim().toLowerCase();
  const query = filters.nameQuery.trim().toLowerCase();

  if (query && !name.includes(query)) {
    return false;
  }

  if (filters.flowFilter === "income" && !isIncome) {
    return false;
  }

  if (filters.flowFilter === "expense" && isIncome) {
    return false;
  }

  if (filters.kindFilter === "root" && !isRoot) {
    return false;
  }

  if (filters.kindFilter === "sub" && isRoot) {
    return false;
  }

  if (filters.subsFilter === "with" && directCount === 0) {
    return false;
  }

  if (filters.subsFilter === "without" && directCount > 0) {
    return false;
  }

  return true;
}