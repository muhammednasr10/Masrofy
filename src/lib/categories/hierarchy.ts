import type { Category } from "@/lib/types/database";
import { compareCategoriesForDisplay } from "@/lib/categories/display-order";
import {
  getCategoryParentId,
  normalizeCategories,
} from "@/lib/categories/normalize";

export function isSubCategory(category: Pick<Category, "parent_category_id">): boolean {
  return getCategoryParentId(category) !== null;
}

export function countCategoryLevels(
  categories: Array<Pick<Category, "parent_category_id">>,
) {
  let main = 0;
  let sub = 0;

  for (const category of categories) {
    if (isSubCategory(category)) {
      sub += 1;
    } else {
      main += 1;
    }
  }

  return { main, sub, total: categories.length };
}

export function buildCategoryDisplayRows(categories: Category[]) {
  const byParent = new Map<string | null, Category[]>();

  for (const category of normalizeCategories(categories)) {
    const key = getCategoryParentId(category);
    const siblings = byParent.get(key);

    if (siblings) {
      siblings.push(category);
    } else {
      byParent.set(key, [category]);
    }
  }

  for (const siblings of byParent.values()) {
    siblings.sort(compareCategoriesForDisplay);
  }

  const rows: Array<{ category: Category; depth: number }> = [];

  function walk(parentId: string | null, depth: number) {
    for (const category of byParent.get(parentId) ?? []) {
      rows.push({ category, depth });
      walk(category.id, depth + 1);
    }
  }

  walk(null, 0);
  return rows;
}

export function getParentCategories(categories: Category[]) {
  return normalizeCategories(categories).filter(
    (category) => getCategoryParentId(category) === null,
  );
}

export function categoryHasChildren(categoryId: string, categories: Category[]) {
  return normalizeCategories(categories).some(
    (category) => getCategoryParentId(category) === categoryId,
  );
}

export function getDirectChildCategories(parentId: string, categories: Category[]) {
  return normalizeCategories(categories)
    .filter((category) => getCategoryParentId(category) === parentId)
    .sort(compareCategoriesForDisplay);
}

export type CategorySelectGroup = {
  parent: Category;
  children: Category[];
};

export function buildCategorySelectGroups(categories: Category[]): CategorySelectGroup[] {
  return getParentCategories(categories).map((parent) => ({
    parent,
    children: getDirectChildCategories(parent.id, categories),
  }));
}

export function getCategorySelectGroupLabel(category: Category) {
  return `${category.icon} ${category.name}`;
}

export function getCategorySelectOptionLabel(
  category: Category,
  role: "standalone" | "parent" | "child" = "standalone",
) {
  const base = `${category.icon} ${category.name}`;

  if (role === "parent") {
    return `${base} — رئيسية`;
  }

  if (role === "child") {
    return `↳ ${base}`;
  }

  return base;
}

export type CategoryPathItem = Pick<Category, "id" | "name" | "icon" | "parent_category_id">;

export function getCategoryChain(category: CategoryPathItem, categories: Category[]) {
  const byId = new Map(categories.map((item) => [item.id, item]));
  const chain: CategoryPathItem[] = [];
  let current: CategoryPathItem | undefined = category;

  while (current) {
    chain.unshift({
      id: current.id,
      name: current.name,
      icon: current.icon,
      parent_category_id: current.parent_category_id,
    });

    const parentId = getCategoryParentId(current);

    if (!parentId) {
      break;
    }

    current = byId.get(parentId);

    if (chain.length > 50) {
      break;
    }
  }

  return chain;
}

export function splitCategoryPath(category: CategoryPathItem, categories: Category[]) {
  const chain = getCategoryChain(category, categories);
  const [root, ...branches] = chain;

  return {
    root: root ?? null,
    branches,
  };
}

export function getCategoryPathLabel(
  category: CategoryPathItem,
  categories: Category[],
) {
  return getCategoryFullPathLabel(category, categories);
}

export function getCategoryFullPathLabel(
  category: CategoryPathItem,
  categories: Category[],
  separator = " › ",
) {
  return getCategoryChain(category, categories)
    .map((item) => `${item.icon} ${item.name}`)
    .join(separator);
}

export function getCategoryDescendantIds(rootId: string, categories: Category[]) {
  const byParent = new Map<string, Category[]>();

  for (const category of normalizeCategories(categories)) {
    const parentId = getCategoryParentId(category);

    if (!parentId) {
      continue;
    }

    const siblings = byParent.get(parentId);

    if (siblings) {
      siblings.push(category);
    } else {
      byParent.set(parentId, [category]);
    }
  }

  const ids = new Set<string>();

  function walk(categoryId: string) {
    for (const child of byParent.get(categoryId) ?? []) {
      ids.add(child.id);
      walk(child.id);
    }
  }

  walk(rootId);
  return ids;
}

export function buildCategoryParentOptions(
  categories: Category[],
  excludeCategoryId?: string | null,
) {
  const excludeIds = new Set<string>();

  if (excludeCategoryId) {
    excludeIds.add(excludeCategoryId);

    for (const id of getCategoryDescendantIds(excludeCategoryId, categories)) {
      excludeIds.add(id);
    }
  }

  return buildCategoryDisplayRows(categories)
    .filter(({ category }) => !excludeIds.has(category.id))
    .map(({ category, depth }) => ({
      category,
      depth,
      label: `${depth > 0 ? `${"—".repeat(depth)} ` : ""}${category.icon} ${category.name}`,
    }));
}

export function getNextCategorySortOrder(
  categories: Category[],
  parentCategoryId: string | null,
) {
  const siblings = parentCategoryId
    ? getDirectChildCategories(parentCategoryId, categories)
    : getParentCategories(categories);

  if (siblings.length === 0) {
    return 1;
  }

  return Math.max(...siblings.map((category) => category.sort_order)) + 1;
}
