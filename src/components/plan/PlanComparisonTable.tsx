"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { PlanComparisonParentRow } from "@/components/plan/PlanComparisonParentRow";
import { compareWithTrailingNamesLast } from "@/lib/categories/display-order";
import { getCategoryBudgetTone } from "@/lib/plan/budget-warning";
import { formatCurrency } from "@/lib/utils/format";
import type { PlanComparison } from "@/lib/types/database";

export default function PlanComparisonTable({
  comparison,
  currency,
  initialOpenCategoryId,
  categoryPlans,
  onCategoryPlanChange,
  rows,
  earnTone = false,
}: {
  comparison: PlanComparison;
  currency: string;
  initialOpenCategoryId?: string | null;
  categoryPlans?: Record<string, string>;
  onCategoryPlanChange?: (categoryId: string, value: string) => void;
  rows?: PlanComparison["expenseRows"];
  earnTone?: boolean;
}) {
  const t = useTranslations();
  const [openIds, setOpenIds] = useState<Set<string>>(() =>
    initialOpenCategoryId ? new Set([initialOpenCategoryId]) : new Set(),
  );

  useEffect(() => {
    if (!initialOpenCategoryId) {
      return;
    }

    document.getElementById(`plan-category-${initialOpenCategoryId}`)?.scrollIntoView({
      block: "center",
    });
  }, [initialOpenCategoryId]);

  function toggleRow(categoryId: string) {
    setOpenIds((current) => {
      const next = new Set(current);

      if (next.has(categoryId)) {
        next.delete(categoryId);
      } else {
        next.add(categoryId);
      }

      return next;
    });
  }

  return (
    <div className="rounded-2xl border border-slate-100 md:x-scroll">
      <table className="stack-table min-w-full text-sm">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
            <th className="px-4 py-3 text-right font-medium">{t("plan.columnCategory")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("common.planned")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("common.actual")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("common.difference")}</th>
            <th className="px-4 py-3 text-right font-medium">{t("common.progress")}</th>
          </tr>
        </thead>
        <tbody>
          {[...(rows ?? comparison.expenseRows)]
            .sort((left, right) => {
              const leftPlanned = onCategoryPlanChange
                ? Number(categoryPlans?.[left.categoryId] || 0)
                : left.planned;
              const rightPlanned = onCategoryPlanChange
                ? Number(categoryPlans?.[right.categoryId] || 0)
                : right.planned;

              const byAmount =
                rightPlanned !== leftPlanned
                  ? rightPlanned - leftPlanned
                  : right.actual - left.actual;

              return compareWithTrailingNamesLast(left.name, right.name, byAmount);
            })
            .map((row) => {
            const children = row.children ?? [];
            const editableChildren = children.filter(
              (child) => !child.categoryId.endsWith(":direct"),
            );
            const childManaged =
              Boolean(onCategoryPlanChange) &&
              !earnTone &&
              editableChildren.length > 0;
            const planned = childManaged
              ? editableChildren.reduce(
                  (total, child) =>
                    total + Number(categoryPlans?.[child.categoryId] ?? child.planned),
                  0,
                )
              : onCategoryPlanChange
                ? Number(categoryPlans?.[row.categoryId] || 0)
                : row.planned;
            const tone = getCategoryBudgetTone(planned, row.actual);

            return (
              <PlanComparisonParentRow
                key={row.categoryId}
                categoryId={row.categoryId}
                name={row.name}
                icon={row.icon}
                planned={planned}
                actual={row.actual}
                difference={row.actual - planned}
                progressPercent={planned > 0 ? (row.actual / planned) * 100 : null}
                currency={currency}
                open={openIds.has(row.categoryId)}
                children={children}
                onToggle={children.length > 0 ? () => toggleRow(row.categoryId) : undefined}
                plannedDraft={
                  childManaged ? String(planned || "") : (categoryPlans?.[row.categoryId] ?? "")
                }
                onPlannedChange={
                  childManaged || !onCategoryPlanChange
                    ? undefined
                    : (value) => onCategoryPlanChange(row.categoryId, value)
                }
                childPlannedDrafts={categoryPlans}
                onChildPlannedChange={onCategoryPlanChange}
                {...tone}
                earnTone={earnTone}
              />
            );
          })}
        </tbody>
      </table>

      {!earnTone && comparison.uncategorizedExpenses > 0 ? (
        <div className="border-t border-slate-100 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          {t("plan.uncategorizedExpenses", {
            amount: formatCurrency(comparison.uncategorizedExpenses, currency),
          })}
        </div>
      ) : null}
    </div>
  );
}
