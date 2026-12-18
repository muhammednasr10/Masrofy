"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import CategoryDetailModal from "@/components/categories/CategoryDetailModal";
import CategoryTableRow from "@/components/categories/CategoryTableRow";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { buildCategoryDisplayRows } from "@/lib/categories/hierarchy";
import { categoryMatchesTableFilters } from "@/lib/categories/table-filters";
import type { Category } from "@/lib/types/database";
import { getVirtualWindow } from "@/lib/ui/virtual-window";

const VIRTUALIZE_AFTER = 40;
const VIRTUAL_ROW_HEIGHT = 64;

type CategoriesTableProps = {
  categories: Category[];
  quickAddSubmitting: boolean;
  onAddSubCategory: (parentCategoryId: string) => void;
  onQuickAddSubCategory: (parent: Category, name: string) => Promise<void>;
  onEdit: (category: Category) => void;
  onDelete: (category: Category) => void;
};

export default function CategoriesTable({
  categories,
  quickAddSubmitting,
  onAddSubCategory,
  onQuickAddSubCategory,
  onEdit,
  onDelete,
}: CategoriesTableProps) {
  const t = useTranslations();
  const rows = useMemo(() => buildCategoryDisplayRows(categories), [categories]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [nameQuery, setNameQuery] = useState("");
  const [flowFilter, setFlowFilter] = useState<"" | "income" | "expense">("");
  const [kindFilter, setKindFilter] = useState<"" | "root" | "sub">("");
  const [subsFilter, setSubsFilter] = useState<"" | "with" | "without">("");
  const [scrollTop, setScrollTop] = useState(0);
  const [viewportHeight, setViewportHeight] = useState(480);
  const scrollRef = useRef<HTMLDivElement>(null);
  const rootCount = rows.filter(({ category }) => !category.parent_category_id).length;
  const subCount = rows.length - rootCount;
  const tableFilters = useMemo(
    () => ({ nameQuery, flowFilter, kindFilter, subsFilter }),
    [nameQuery, flowFilter, kindFilter, subsFilter],
  );
  const filteredRows = rows.filter(({ category }) =>
    categoryMatchesTableFilters(category, categories, tableFilters),
  );
  const shouldVirtualize = filteredRows.length > VIRTUALIZE_AFTER;
  const virtualWindow = useMemo(
    () =>
      shouldVirtualize
        ? getVirtualWindow({
            scrollTop,
            viewportHeight,
            itemCount: filteredRows.length,
            itemHeight: VIRTUAL_ROW_HEIGHT,
            overscan: 6,
          })
        : {
            start: 0,
            end: filteredRows.length,
            offsetTop: 0,
            totalHeight: filteredRows.length * VIRTUAL_ROW_HEIGHT,
          },
    [filteredRows.length, scrollTop, shouldVirtualize, viewportHeight],
  );
  const visibleRows = shouldVirtualize
    ? filteredRows.slice(virtualWindow.start, virtualWindow.end)
    : filteredRows;
  const filterClass =
    "mt-2 w-full rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-normal text-slate-700 outline-none focus:border-emerald-500";

  const selectedCategory = useMemo(
    () => (selectedCategoryId ? categories.find((item) => item.id === selectedCategoryId) : undefined),
    [categories, selectedCategoryId],
  );

  useEffect(() => {
    const node = scrollRef.current;
    if (!node || !shouldVirtualize) {
      return;
    }

    function measure() {
      if (!scrollRef.current) return;
      setViewportHeight(scrollRef.current.clientHeight);
    }

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldVirtualize]);

  useEffect(() => {
    setScrollTop(0);
    if (scrollRef.current) {
      scrollRef.current.scrollTop = 0;
    }
  }, [nameQuery, flowFilter, kindFilter, subsFilter]);

  if (rows.length === 0) {
    return (
      <p className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center text-sm text-slate-500">
        {t("categories.empty")}
      </p>
    );
  }

  return (
    <>
      <p className="mt-6 text-sm text-slate-600">
        <span className="font-semibold text-slate-900">
          {t("categories.rootCount", { count: String(rootCount) })}
        </span>
        <span className="mx-2 text-slate-300">•</span>
        <span className="font-semibold text-slate-900">
          {t("categories.subCount", { count: String(subCount) })}
        </span>
      </p>

      <div
        ref={scrollRef}
        onScroll={
          shouldVirtualize
            ? (event) => setScrollTop(event.currentTarget.scrollTop)
            : undefined
        }
        className={`mt-3 x-scroll ${shouldVirtualize ? "max-h-[70vh] overflow-y-auto" : ""}`}
      >
        <table className="min-w-full text-sm">
          <thead className="sticky top-0 z-10 bg-white">
            <tr className="border-b border-slate-200 text-slate-500">
              <th className="px-3 py-3 text-right align-top font-medium">
                {t("categories.columnName")}
                <input
                  type="search"
                  value={nameQuery}
                  onChange={(event) => setNameQuery(event.target.value)}
                  placeholder={t("categories.filterName")}
                  aria-label={t("categories.filterName")}
                  className={filterClass}
                />
              </th>
              <th className="px-3 py-3 text-right align-top font-medium">
                {t("categories.columnType")}
                <select
                  value={flowFilter}
                  onChange={(event) => setFlowFilter(event.target.value as "" | "income" | "expense")}
                  aria-label={t("categories.columnType")}
                  className={filterClass}
                >
                  <option value="">{t("categories.filterAll")}</option>
                  <option value="income">{t("categories.flowIncome")}</option>
                  <option value="expense">{t("categories.flowExpense")}</option>
                </select>
              </th>
              <th className="px-3 py-3 text-right align-top font-medium">
                {t("categories.columnKind")}
                <select
                  value={kindFilter}
                  onChange={(event) => setKindFilter(event.target.value as "" | "root" | "sub")}
                  aria-label={t("categories.columnKind")}
                  className={filterClass}
                >
                  <option value="">{t("categories.filterAll")}</option>
                  <option value="root">{t("categories.typeRootShort")}</option>
                  <option value="sub">{t("categories.typeSubShort")}</option>
                </select>
              </th>
              <th className="px-3 py-3 text-right align-top font-medium">
                {t("categories.columnSubs")}
                <select
                  value={subsFilter}
                  onChange={(event) => setSubsFilter(event.target.value as "" | "with" | "without")}
                  aria-label={t("categories.columnSubs")}
                  className={filterClass}
                >
                  <option value="">{t("categories.filterAll")}</option>
                  <option value="with">{t("categories.filterHasSubs")}</option>
                  <option value="without">{t("categories.filterNoSubs")}</option>
                </select>
              </th>
              <th className="px-3 py-3 text-right align-top font-medium">{t("categories.columnActions")}</th>
            </tr>
          </thead>
          <tbody>
            {filteredRows.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-3 py-8 text-center text-sm text-slate-500">
                  {t("categories.filterEmpty")}
                </td>
              </tr>
            ) : null}
            {shouldVirtualize && virtualWindow.offsetTop > 0 ? (
              <tr aria-hidden className="pointer-events-none">
                <td
                  colSpan={5}
                  style={{ height: virtualWindow.offsetTop, padding: 0, border: 0 }}
                />
              </tr>
            ) : null}
            {visibleRows.map(({ category, depth }) => (
              <CategoryTableRow
                key={category.id}
                category={category}
                depth={depth}
                categories={categories}
                onSelect={setSelectedCategoryId}
                onAddSubCategory={onAddSubCategory}
                onEdit={onEdit}
                onDelete={onDelete}
              />
            ))}
            {shouldVirtualize ? (
              <tr aria-hidden className="pointer-events-none">
                <td
                  colSpan={5}
                  style={{
                    height: Math.max(
                      0,
                      virtualWindow.totalHeight -
                        virtualWindow.offsetTop -
                        visibleRows.length * VIRTUAL_ROW_HEIGHT,
                    ),
                    padding: 0,
                    border: 0,
                  }}
                />
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {selectedCategory ? (
        <CategoryDetailModal
          category={selectedCategory}
          categories={categories}
          quickAddSubmitting={quickAddSubmitting}
          onClose={() => setSelectedCategoryId(null)}
          onOpenCategory={setSelectedCategoryId}
          onAddSubCategory={onAddSubCategory}
          onQuickAddSubCategory={onQuickAddSubCategory}
          onEdit={onEdit}
          onDelete={(category) => {
            setSelectedCategoryId(null);
            onDelete(category);
          }}
        />
      ) : null}
    </>
  );
}