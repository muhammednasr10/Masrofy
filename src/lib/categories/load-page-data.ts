import type { SupabaseClient } from "@supabase/supabase-js";
import { isGenericCategoryIcon, matchCategoryIcon } from "@/lib/categories/icon-hints";
import type { Category } from "@/lib/types/database";

/** Load categories and backfill suggested icons when the current icon is generic. */
export async function loadCategoriesWithIconHints(
  supabase: SupabaseClient,
): Promise<Category[]> {
  const { data } = await supabase
    .from("categories")
    .select("*")
    .order("sort_order", { ascending: true });

  const loaded = (data ?? []) as Category[];
  const byId = new Map(loaded.map((category) => [category.id, category]));
  const updates = loaded.flatMap((category) => {
    const parent = category.parent_category_id
      ? byId.get(category.parent_category_id)
      : undefined;
    const specific = matchCategoryIcon(category.name);
    const fromParent = parent ? matchCategoryIcon(parent.name) : null;
    const suggested = specific ?? (isGenericCategoryIcon(category.icon) ? fromParent : null);

    if (!suggested || suggested === category.icon) {
      return [];
    }

    return [{ id: category.id, icon: suggested }];
  });

  if (updates.length === 0) {
    return loaded;
  }

  await Promise.all(
    updates.map((update) =>
      supabase.from("categories").update({ icon: update.icon }).eq("id", update.id),
    ),
  );

  const iconById = new Map(updates.map((update) => [update.id, update.icon]));
  return loaded.map((category) =>
    iconById.has(category.id)
      ? { ...category, icon: iconById.get(category.id)! }
      : category,
  );
}
