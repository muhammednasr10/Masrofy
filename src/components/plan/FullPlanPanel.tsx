"use client";

import { useEffect, useState } from "react";
import FullPlanRow from "@/components/plan/FullPlanRow";
import {
  buildScopedPlanRows,
  collectConfirmedScopedLines,
  isCategoryRowVisible,
  type PlanKindTab,
} from "@/lib/plan/full-plan-rows";
import { buildRollupParentPatch } from "@/lib/plan/horizon-rollup";
import PlanAutoSaveHint, { type PlanAutoSaveStatus } from "@/components/plan/PlanAutoSaveHint";
import { sumHorizonExpenses, type HorizonLineDraft } from "@/lib/plan/horizon";
import type { MonthPlanOverrides } from "@/lib/plan/month-overrides";
import { formatCurrency } from "@/lib/utils/format";
import type { Category, Wallet } from "@/lib/types/database";

const PLAN_KIND_TABS: Array<{ id: PlanKindTab; label: string }> = [
  { id: "income", label: "خطة الدخل" },
  { id: "expense", label: "خطة المصاريف" },
];

export default function FullPlanPanel({
  currency,
  categories,
  lines,
  wallets,
  saveStatus,
  monthStart,
  monthEnd,
  monthOverrides,
  onLineChange,
  onAddCategory,
}: {
  currency: string;
  categories: Category[];
  lines: Record<string, HorizonLineDraft>;
  wallets: Wallet[];
  saveStatus: PlanAutoSaveStatus;
  monthStart: string;
  monthEnd: string;
  monthOverrides: MonthPlanOverrides;
  onLineChange: (categoryId: string, patch: Partial<HorizonLineDraft>) => void;
  onAddCategory: () => void;
}) {
  const [planKind, setPlanKind] = useState<PlanKindTab>("expense");
  const [expandedParentIds, setExpandedParentIds] = useState<Set<string>>(() => new Set());
  const { scopedCategories, rows } = buildScopedPlanRows(categories, lines, planKind);
  const categoriesById = new Map(scopedCategories.map((category) => [category.id, category]));
  const visibleRows = rows.filter(({ category }) =>
    isCategoryRowVisible(category, categoriesById, expandedParentIds),
  );
  const scopedLines = collectConfirmedScopedLines(rows, scopedCategories, lines);
  const hasOngoing = scopedLines.some((line) => !line.endDate);
  const periodTotal = sumHorizonExpenses(scopedLines);
  const baselineMonthTotal = sumHorizonExpenses(scopedLines, monthStart, monthEnd);
  const incomeOverride = monthOverrides.income;
  const monthOverrideDelta = Object.values(monthOverrides.byCategory).reduce(
    (total, override) => total + (override.amount - override.baseline),
    0,
  );
  const monthTotal =
    planKind === "expense"
      ? baselineMonthTotal + monthOverrideDelta
      : incomeOverride
        ? incomeOverride.amount
        : baselineMonthTotal;
  const emptyLabel =
    planKind === "income"
      ? "مفيش فئات دخل لسه. اضغط «إضافة فئة» واختَر نوعها دخل."
      : "مفيش فئات مصاريف لسه. اضغط «إضافة فئة» للبدء.";
  const amountAriaPrefix = planKind === "income" ? "دخل" : "مصروف";
  const totalLabel = planKind === "income" ? "إجمالي الدخل" : "إجمالي المصاريف";

  useEffect(() => {
    for (const category of scopedCategories) {
      const patch = buildRollupParentPatch(category.id, scopedCategories, lines);

      if (patch) {
        onLineChange(category.id, patch);
      }
    }
    // Sync derived parent amount/dates when children change.
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onLineChange identity is unstable
  }, [scopedCategories, lines]);

  function toggleParent(categoryId: string) {
    setExpandedParentIds((current) => {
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
    <div className="space-y-6">
      <div className="flex flex-wrap gap-2">
        {PLAN_KIND_TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setPlanKind(tab.id)}
            className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
              planKind === tab.id
                ? "bg-emerald-600 text-white"
                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-sm text-slate-500">
            لو الفئة فيها فروع بمبلغ: المبلغ مجموع الفروع، والفترة أوسع مدى منهم (وتقدر تعدّلها يدوي). «محتمل»
            مش بيتحسب في الإجماليات. علّم «مستمرة» لو الفئة مكملة من غير تاريخ نهاية. اليوم هو يوم الشهر المتوقع، ولما ييجي الميعاد هتوصلك رسالة. المحفظة هي اللي يتخصم منها المصروف أو يتزاد عليها الدخل لما تقول آه. أي تعديل بيتحفظ تلقائي.
          </p>
          <PlanAutoSaveHint status={saveStatus} />
        </div>
        <button
          type="button"
          onClick={onAddCategory}
          className="shrink-0 rounded-2xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-medium text-emerald-700 transition hover:bg-emerald-100"
        >
          + إضافة فئة
        </button>
      </div>

      {monthOverrides.hasDifferences ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          الشهر المفتوح فيه تعديلات محفوظة من تبويب «الشهر». المبالغ هنا في وضع الخطة هي الأساس، والشهر ده بيستخدم قيم مختلفة في المقارنة والحساب.
          {incomeOverride ? (
            <span className="mt-1 block text-xs text-amber-800">
              دخل الشهر المفتوح: {formatCurrency(incomeOverride.amount, currency)} بدل{" "}
              {formatCurrency(incomeOverride.baseline, currency)}
            </span>
          ) : null}
        </div>
      ) : null}

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
          {emptyLabel}
        </p>
      ) : (
        <div className="rounded-2xl border border-slate-100 md:overflow-hidden">
          <table className="stack-table w-full text-sm md:table-fixed">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-500">
                <th className="w-[14%] px-2 py-3 text-center font-medium">الفئة</th>
                <th className="w-[10%] px-1 py-3 text-center font-medium">المبلغ</th>
                <th className="w-[10%] px-1 py-3 text-center font-medium">التكرار</th>
                <th className="w-[10%] px-1 py-3 text-center font-medium">الحالة</th>
                <th className="w-[7%] px-1 py-3 text-center font-medium">اليوم</th>
                <th className="w-[14%] px-1 py-3 text-center font-medium">المحفظة</th>
                <th className="w-[12%] px-1 py-3 text-center font-medium">البداية</th>
                <th className="w-[12%] px-1 py-3 text-center font-medium">النهاية</th>
                <th className="w-[11%] px-1 py-3 text-center font-medium">إجمالي الفترة</th>
              </tr>
            </thead>
            <tbody>
              {visibleRows.map(({ category, depth }) => {
                const line = lines[category.id];

                if (!line) {
                  return null;
                }

                return (
                  <FullPlanRow
                    key={category.id}
                    category={category}
                    depth={depth}
                    line={line}
                    scopedCategories={scopedCategories}
                    lines={lines}
                    currency={currency}
                    wallets={wallets}
                    amountAriaPrefix={amountAriaPrefix}
                    monthOverride={monthOverrides.byCategory[category.id] ?? null}
                    isOpen={expandedParentIds.has(category.id)}
                    onToggleParent={toggleParent}
                    onLineChange={onLineChange}
                  />
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {totalLabel} (مؤكد فقط){" "}
          <span className="mt-1 block text-lg font-semibold text-slate-900">
            {formatCurrency(periodTotal, currency)}
          </span>
          {hasOngoing ? (
            <span className="mt-1 block text-xs text-slate-500">
              الفئات المستمرة مش داخلة هنا، وداخلة في الشهر المفتوح.
            </span>
          ) : null}
        </div>
        <div className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          في الشهر المفتوح (مؤكد فقط){" "}
          <span className="mt-1 block text-lg font-semibold text-emerald-900">
            {formatCurrency(monthTotal, currency)}
          </span>
          {monthOverrides.hasDifferences ? (
            <span className="mt-1 block text-xs text-emerald-700">
              شامل تعديلات تبويب الشهر على الشهر المفتوح.
            </span>
          ) : null}
        </div>
      </div>

    </div>
  );
}
