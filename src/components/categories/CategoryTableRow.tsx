"use client";

import CategoryRowActions from "@/components/categories/CategoryRowActions";
import CategorySubCountBadges from "@/components/categories/CategorySubCountBadges";
import CategoryTypeBadge from "@/components/categories/CategoryTypeBadge";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { getCategoryFlow } from "@/lib/categories/flow";
import { getCategoryDescendantIds, getDirectChildCategories } from "@/lib/categories/hierarchy";
import type { Category } from "@/lib/types/database";

type CategoryTableRowProps = {
  category: Category;
  depth: number;
  categories: Category[];
  onSelect: (categoryId: string) => void;
  onAddSubCategory: (parentCategoryId: string) => void;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

export default function CategoryTableRow({
  category,
  depth,
  categories,
  onSelect,
  onAddSubCategory,
  onEdit,
  onDelete,
}: CategoryTableRowProps) {
  const t = useTranslations();
  const isIncome = getCategoryFlow(category) === "income";
  const isRoot = !category.parent_category_id;
  const directCount = getDirectChildCategories(category.id, categories).length;
  const totalCount = getCategoryDescendantIds(category.id, categories).size;

  return (
    <tr
      className={`border-b border-slate-100 last:border-0 ${
        isRoot ? "bg-emerald-50/80" : "bg-amber-50/70"
      }`}
    >
      <td data-span className="px-3 py-3">
        <button
          type="button"
          onClick={() => onSelect(category.id)}
          className="flex min-w-0 items-center gap-3 text-start"
          style={{ paddingInlineStart: `${depth * 1.25}rem` }}
        >
          <span
            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl ${
              isRoot ? "bg-emerald-200" : "bg-amber-200"
            }`}
          >
            {category.icon}
          </span>
          <span className="min-w-0">
            <span className="block wrap-text font-semibold text-slate-900">{category.name}</span>
            <span className="mt-0.5 block text-xs font-normal text-slate-400">
              {t("categories.openDetails")}
            </span>
          </span>
        </button>
      </td>
      <td data-label={t("categories.columnType")} className="px-3 py-3">
        <CategoryTypeBadge
          label={isIncome ? t("categories.flowIncome") : t("categories.flowExpense")}
          tone={isIncome ? "income" : "expense"}
        />
      </td>
      <td data-label={t("categories.columnKind")} className="px-3 py-3">
        <CategoryTypeBadge
          label={isRoot ? t("categories.typeRootShort") : t("categories.typeSubShort")}
        />
      </td>
      <td data-label={t("categories.columnSubs")} className="px-3 py-3">
        <CategorySubCountBadges directCount={directCount} totalCount={totalCount} />
      </td>
      <td data-label={t("categories.columnActions")} className="px-3 py-3">
        <CategoryRowActions
          onAddSub={() => onAddSubCategory(category.id)}
          onEdit={() => onEdit(category)}
          onDelete={() => onDelete(category)}
        />
      </td>
    </tr>
  );
}