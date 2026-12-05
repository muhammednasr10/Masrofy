"use client";

import { useEffect, useMemo, useState } from "react";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import CategorySearchSelect from "@/components/categories/CategorySearchSelect";
import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useCategoryForm } from "@/hooks/useCategoryForm";
import type { CategoryConsentDecision } from "@/lib/expenses/draft-category-resolution";
import type { Category } from "@/lib/types/database";

type DraftCategoryResolutionModalProps = {
  open: boolean;
  categoryName: string;
  categories: Category[];
  onDecide: (decision: CategoryConsentDecision) => void;
  onCategoryCreated?: (category: Category) => void;
  onClose: () => void;
};

export default function DraftCategoryResolutionModal({
  open,
  categoryName,
  categories,
  onDecide,
  onCategoryCreated,
  onClose,
}: DraftCategoryResolutionModalProps) {
  const t = useTranslations();
  const [mode, setMode] = useState<"choose" | "link">("choose");
  const [linkCategoryId, setLinkCategoryId] = useState("");

  useEffect(() => {
    setMode("choose");
    setLinkCategoryId("");
  }, [categoryName]);

  const categoryForm = useCategoryForm(categories, (category) => {
    onCategoryCreated?.(category);
    onDecide({ action: "create", categoryId: category.id });
    setMode("choose");
    setLinkCategoryId("");
  });

  const prompt = useMemo(
    () => t("expenses.categoryMissingPrompt", { name: categoryName }),
    [categoryName, t],
  );

  if (!open) {
    return null;
  }

  return (
    <>
      <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-md" zIndexClassName="z-[90]">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">{t("expenses.categoryMissingTitle")}</h2>
            <p className="mt-2 text-sm text-slate-600">{prompt}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full px-3 py-1 text-sm text-slate-500 hover:bg-slate-100"
          >
            {t("common.close")}
          </button>
        </div>

        {mode === "choose" ? (
          <div className="mt-5 space-y-2">
            <button
              type="button"
              onClick={() => categoryForm.openForm(null, categoryName)}
              className="w-full rounded-2xl bg-emerald-600 px-4 py-3 text-sm font-medium text-white hover:bg-emerald-700"
            >
              {t("expenses.categoryMissingCreate")}
            </button>
            <button
              type="button"
              onClick={() => setMode("link")}
              className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-800 hover:bg-slate-50"
            >
              {t("expenses.categoryMissingLink")}
            </button>
            <button
              type="button"
              onClick={() => onDecide({ action: "exclude" })}
              className="w-full rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-700 hover:bg-red-100"
            >
              {t("expenses.categoryMissingExclude")}
            </button>
          </div>
        ) : (
          <div className="mt-5 space-y-3">
            <CategorySearchSelect
              categories={categories}
              value={linkCategoryId}
              onChange={setLinkCategoryId}
              allowEmpty
              listInFlow
              placeholder={t("expenses.formCategory")}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  setMode("choose");
                  setLinkCategoryId("");
                }}
                className="rounded-2xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50"
              >
                {t("common.back")}
              </button>
              <button
                type="button"
                disabled={!linkCategoryId}
                onClick={() => {
                  if (!linkCategoryId) {
                    return;
                  }
                  onDecide({ action: "link", categoryId: linkCategoryId });
                  setMode("choose");
                  setLinkCategoryId("");
                }}
                className="rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {t("expenses.categoryMissingLinkConfirm")}
              </button>
            </div>
          </div>
        )}
      </ModalShell>

      {categoryForm.form ? (
        <CategoryFormModal
          form={categoryForm.form}
          categories={categories}
          submitting={categoryForm.submitting}
          error={categoryForm.error}
          onChange={categoryForm.setForm}
          onSubmit={categoryForm.handleSubmit}
          onClose={categoryForm.closeForm}
          zIndexClassName="z-[100]"
          compact
        />
      ) : null}
    </>
  );
}
