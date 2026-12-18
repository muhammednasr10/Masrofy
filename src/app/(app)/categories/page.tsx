"use client";

import CategoriesTable from "@/components/categories/CategoriesTable";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import { useCategoriesPage } from "@/hooks/useCategoriesPage";

export default function CategoriesPage() {
  const t = useTranslations();
  const {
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
  } = useCategoriesPage();

  if (loading) {
    return <PageLoading label={t("common.loading")} />;
  }

  return (
    <>
      <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 data-tour="categories-heading" className="text-xl font-semibold text-slate-900">
              {t("nav.categories")}
            </h2>
            <p className="mt-1 text-sm text-slate-500">{t("categories.headerHint")}</p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              data-tour="categories-import"
              disabled={importingDefaults}
              onClick={() => void handleImportDefaults()}
              className="inline-flex items-center justify-center rounded-2xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-medium text-emerald-800 transition hover:bg-emerald-100 disabled:opacity-60"
            >
              {importingDefaults ? t("categories.importDefaultsLoading") : t("categories.importDefaults")}
            </button>
            <button
              type="button"
              data-tour="categories-add"
              onClick={() => openForm()}
              className="inline-flex items-center justify-center rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700"
            >
              + {t("categories.typeRoot")}
            </button>
          </div>
        </div>

        {message ? (
          <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">{message}</p>
        ) : null}

        {error && !form ? (
          <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        <CategoriesTable
          categories={categories}
          quickAddSubmitting={quickAddSubmitting}
          onAddSubCategory={(parentCategoryId) => openForm(parentCategoryId)}
          onQuickAddSubCategory={handleQuickAddSubCategory}
          onEdit={openEditForm}
          onDelete={handleDelete}
        />
      </section>

      {form ? (
        <CategoryFormModal
          form={form}
          categories={categories}
          submitting={submitting}
          error={error}
          onChange={setForm}
          onSubmit={handleSubmit}
          onClose={closeForm}
        />
      ) : null}
    </>
  );
}
