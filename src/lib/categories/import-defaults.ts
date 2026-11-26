import type { SupabaseClient } from "@supabase/supabase-js";
import type { Category, DefaultCategory } from "@/lib/types/database";

export type ImportDefaultCategoriesResult = {
  inserted: number;
  synced: number;
};

export function findMatchingDefaultCategory(
  catalog: DefaultCategory[],
  name: string,
  parentCategoryId: string | null,
  categories: Category[],
): DefaultCategory | null {
  const trimmedName = name.trim();
  const parentName = parentCategoryId
    ? (categories.find((category) => category.id === parentCategoryId)?.name ?? null)
    : null;

  return (
    catalog.find(
      (item) =>
        item.is_active &&
        item.name === trimmedName &&
        (item.parent_name ?? null) === (parentName ?? null),
    ) ?? null
  );
}

/** Active catalog rows the user does not own yet (adoptable via import). */
export function countMissingDefaultCategories(
  catalog: Array<Pick<DefaultCategory, "name" | "parent_name" | "is_active">>,
  categories: Array<Pick<Category, "id" | "name" | "parent_category_id">>,
) {
  const rootIdByName = new Map<string, string>();
  const childNamesByParentId = new Map<string, Set<string>>();

  for (const category of categories) {
    if (!category.parent_category_id) {
      rootIdByName.set(category.name, category.id);
      continue;
    }

    const siblings = childNamesByParentId.get(category.parent_category_id) ?? new Set<string>();
    siblings.add(category.name);
    childNamesByParentId.set(category.parent_category_id, siblings);
  }

  let missing = 0;

  for (const item of catalog) {
    if (item.is_active === false) {
      continue;
    }

    if (!item.parent_name) {
      if (!rootIdByName.has(item.name)) {
        missing += 1;
      }
      continue;
    }

    const parentId = rootIdByName.get(item.parent_name);
    if (!parentId || !childNamesByParentId.get(parentId)?.has(item.name)) {
      missing += 1;
    }
  }

  return missing;
}

export async function loadActiveDefaultCategories(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("default_categories")
    .select("*")
    .eq("is_active", true)
    .order("sort_order", { ascending: true });

  if (error) {
    return { catalog: [] as DefaultCategory[], error: error.message };
  }

  return { catalog: (data ?? []) as DefaultCategory[], error: null };
}

export async function importDefaultCategories(
  supabase: SupabaseClient,
): Promise<{ result: ImportDefaultCategoriesResult | null; error: string | null }> {
  const { data, error } = await supabase.rpc("import_default_categories");

  if (error) {
    return { result: null, error: error.message };
  }

  const payload = data as Partial<ImportDefaultCategoriesResult> | null;

  return {
    result: {
      inserted: payload?.inserted ?? 0,
      synced: payload?.synced ?? 0,
    },
    error: null,
  };
}
