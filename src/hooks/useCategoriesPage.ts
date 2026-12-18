"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  categoryToFormState,
  emptyCategoryForm,
  getCategoryFlow,
  importDefaultCategories,
  insertCategory,
  categoryHasChildren,
  getCategoryDescendantIds,
  updateCategory,
} from "@/lib/categories";
import { loadCategoriesWithIconHints } from "@/lib/categories/load-page-data";
import type { CategoryFormState } from "@/lib/categories/form";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/lib/types/database";

export function useCategoriesPage() {
  const t = useTranslations();
  const [categories, setCategories] = useState<Category[]>([]);
  const [form, setForm] = useState<CategoryFormState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [importingDefaults, setImportingDefaults] = useState(false);
  const [quickAddSubmitting, setQuickAddSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  async function loadCategories() {
    const supabase = createClient();
    const loaded = await loadCategoriesWithIconHints(supabase);
    setCategories(loaded);
    setLoading(false);
  }

  useEffect(() => {
    void loadCategories();
  }, []);

  function openForm(parentCategoryId: string | null = null) {
    const parent = parentCategoryId
      ? categories.find((category) => category.id === parentCategoryId)
      : undefined;
    setForm(
      emptyCategoryForm(
        parentCategoryId,
        parent ? getCategoryFlow(parent) : "expense",
      ),
    );
    setError(null);
    setMessage(null);
  }

  function openEditForm(category: Category) {
    setForm(categoryToFormState(category));
    setError(null);
    setMessage(null);
  }

  function closeForm() {
    setForm(null);
    setError(null);
  }

  async function saveCategory(formState: CategoryFormState) {
    const supabase = createClient();

    if (formState.editingCategoryId) {
      const result = await updateCategory(supabase, formState, categories);

      if (result.error || !result.category) {
        setError(result.error ?? t("categories.errUpdateFailed"));
        return false;
      }

      setCategories((current) =>
        current.map((item) => (item.id === result.category!.id ? result.category! : item)),
      );
      return true;
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      setError(t("categories.errLoginRequired"));
      return false;
    }

    const result = await insertCategory(supabase, user.id, formState, categories);

    if (result.error || !result.category) {
      setError(result.error ?? t("categories.errSaveFailed"));
      return false;
    }

    setCategories((current) => {
      const existingIndex = current.findIndex((item) => item.id === result.category!.id);
      if (existingIndex >= 0) {
        return current.map((item) => (item.id === result.category!.id ? result.category! : item));
      }

      return [...current, result.category!];
    });
    return true;
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!form) {
      return;
    }

    setSubmitting(true);
    setError(null);

    const saved = await saveCategory(form);

    if (saved) {
      closeForm();
    }

    setSubmitting(false);
  }

  async function handleQuickAddSubCategory(parent: Category, name: string) {
    setQuickAddSubmitting(true);
    setError(null);
    setMessage(null);

    const formState = emptyCategoryForm(parent.id, getCategoryFlow(parent));
    formState.name = name;
    formState.icon = parent.icon;
    formState.color = parent.color;

    const saved = await saveCategory(formState);

    if (!saved) {
      setQuickAddSubmitting(false);
      return;
    }

    setQuickAddSubmitting(false);
  }

  async function handleImportDefaults() {
    setImportingDefaults(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { result, error: importError } = await importDefaultCategories(supabase);

    if (importError || !result) {
      setError(importError ?? t("categories.importDefaultsError"));
      setImportingDefaults(false);
      return;
    }

    await loadCategories();

    if (result.inserted === 0 && result.synced === 0) {
      setMessage(t("categories.importDefaultsNothing"));
    } else {
      setMessage(
        t("categories.importDefaultsSuccess", {
          inserted: String(result.inserted),
          synced: String(result.synced),
        }),
      );
    }

    setImportingDefaults(false);
  }

  async function handleDelete(category: Category) {
    const hasChildren = categoryHasChildren(category.id, categories);
    const messageText = hasChildren
      ? t("categories.deleteConfirmWithChildren", { name: category.name })
      : t("categories.deleteConfirm", { name: category.name });

    if (!window.confirm(messageText)) {
      return;
    }

    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("categories")
      .delete()
      .eq("id", category.id);

    if (deleteError) {
      setError(deleteError.message);
      return;
    }

    setCategories((current) => {
      const removeIds = new Set([category.id, ...getCategoryDescendantIds(category.id, current)]);

      return current.filter((item) => !removeIds.has(item.id));
    });
  }

  return {
    categories,
    form,
    setForm,
    loading,
    submitting,
    importingDefaults,
    quickAddSubmitting,
    error,
    message,
    openForm,
    openEditForm,
    closeForm,
    handleSubmit,
    handleQuickAddSubCategory,
    handleImportDefaults,
    handleDelete,
  };
}
