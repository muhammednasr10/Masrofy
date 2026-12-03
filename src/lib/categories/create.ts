import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildCategoryPayload,
  buildCategoryUpdatePayload,
  type CategoryFormState,
} from "@/lib/categories/form";
import { getCategoryFlow } from "@/lib/categories/flow";
import { getNextCategorySortOrder } from "@/lib/categories/hierarchy";
import {
  findMatchingDefaultCategory,
  loadActiveDefaultCategories,
} from "@/lib/categories/import-defaults";
import type { Category } from "@/lib/types/database";

function withInheritedFlow(form: CategoryFormState, categories: Category[]): CategoryFormState {
  if (!form.parentCategoryId) {
    return form;
  }

  const parent = categories.find((category) => category.id === form.parentCategoryId);

  if (!parent) {
    return form;
  }

  return { ...form, flow: getCategoryFlow(parent) };
}

export async function insertCategory(
  supabase: SupabaseClient,
  userId: string,
  form: CategoryFormState,
  categories: Category[],
): Promise<{ category: Category | null; error: string | null }> {
  let resolvedForm = withInheritedFlow(form, categories);
  const { catalog } = await loadActiveDefaultCategories(supabase);
  const defaultMatch = findMatchingDefaultCategory(
    catalog,
    form.name,
    form.parentCategoryId,
    categories,
  );

  if (defaultMatch) {
    resolvedForm = {
      ...form,
      name: defaultMatch.name,
      icon: defaultMatch.icon,
      color: defaultMatch.color,
      flow: defaultMatch.flow ?? form.flow,
    };

    const existing = categories.find(
      (category) =>
        category.name === defaultMatch.name &&
        (category.parent_category_id ?? null) === (resolvedForm.parentCategoryId ?? null),
    );

    if (existing) {
      const { data, error } = await supabase
        .from("categories")
        .update({
          icon: defaultMatch.icon,
          color: defaultMatch.color,
          flow: defaultMatch.flow ?? existing.flow,
          special_key: defaultMatch.special_key ?? existing.special_key ?? null,
        })
        .eq("id", existing.id)
        .select("*")
        .single();

      if (error) {
        return { category: null, error: error.message };
      }

      return { category: data as Category, error: null };
    }
  }

  const sortOrder = getNextCategorySortOrder(categories, resolvedForm.parentCategoryId);
  const { data, error } = await supabase
    .from("categories")
    .insert({
      ...buildCategoryPayload(resolvedForm, userId, sortOrder),
      special_key: defaultMatch?.special_key ?? null,
    })
    .select("*")
    .single();

  if (error) {
    return { category: null, error: error.message };
  }

  if (!defaultMatch) {
    notifyAdminOfCategory(supabase, data.id);
  }

  return { category: data as Category, error: null };
}

function notifyAdminOfCategory(supabase: SupabaseClient, categoryId: string) {
  void (async () => {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    const token = session?.access_token;

    if (!token) {
      return;
    }

    await fetch("/api/admin/notify-category-suggestion", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ categoryId }),
    });
  })().catch(() => {
    // Notification is best-effort.
  });
}

export async function updateCategory(
  supabase: SupabaseClient,
  form: CategoryFormState,
  categories: Category[] = [],
): Promise<{ category: Category | null; error: string | null }> {
  if (!form.editingCategoryId) {
    return { category: null, error: "missing_category_id" };
  }

  const resolvedForm = withInheritedFlow(form, categories);

  const { data, error } = await supabase
    .from("categories")
    .update(buildCategoryUpdatePayload(resolvedForm))
    .eq("id", form.editingCategoryId)
    .select("*")
    .single();

  if (error) {
    return { category: null, error: error.message };
  }

  return { category: data as Category, error: null };
}
