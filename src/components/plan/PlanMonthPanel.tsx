"use client";

import HeaderMonthSwitcher from "@/components/layout/HeaderMonthSwitcher";
import PlanAutoSaveHint, { type PlanAutoSaveStatus } from "@/components/plan/PlanAutoSaveHint";
import PlanComparisonTable from "@/components/plan/PlanComparisonTable";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { formatCurrency } from "@/lib/utils/format";
import type { PlanComparison } from "@/lib/types/database";

export default function PlanMonthPanel({
  currency,
  comparison,
  incomeRows,
  expenseRows,
  plannedIncome,
  categoryPlans,
  notes,
  saveStatus,
  allocatedExpenses,
  remainingIncome,
  openCategoryId,
  onPlannedIncomeChange,
  onCategoryPlanChange,
  onNotesChange,
  onAddCategory,
}: {
  currency: string;
  comparison: PlanComparison;
  incomeRows: PlanComparison["incomeRows"];
  expenseRows: PlanComparison["expenseRows"];
  plannedIncome: string;
  categoryPlans: Record<string, string>;
  notes: string;
  saveStatus: PlanAutoSaveStatus;
  allocatedExpenses: number;
  remainingIncome: number;
  openCategoryId: string | null;
  onPlannedIncomeChange: (value: string) => void;
  onCategoryPlanChange: (categoryId: string, value: string) => void;
  onNotesChange: (value: string) => void;
  onAddCategory: () => void;
}) {
  const t = useTranslations();

  return (
    <>
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">{t("plan.monthCompareTitle")}</h2>
          <p className="mt-1 text-sm text-slate-500">{t("plan.monthCompareHint")}</p>
          <div className="mt-1">
            <PlanAutoSaveHint status={saveStatus} />
          </div>
        </div>
        <HeaderMonthSwitcher />
      </div>

      <div className="mt-6 space-y-8">
        <div data-tour="plan-income" className="space-y-3">
          <h3 className="text-lg font-semibold text-slate-900">{t("plan.monthIncome")}</h3>
          <PlanComparisonTable
            comparison={comparison}
            currency={currency}
            rows={incomeRows}
            earnTone
            categoryPlans={{ income: plannedIncome }}
            onCategoryPlanChange={(_categoryId, value) => onPlannedIncomeChange(value)}
          />
        </div>

        <div data-tour="plan-expenses" className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-lg font-semibold text-slate-900">{t("plan.monthExpenses")}</h3>
            <button
              type="button"
              onClick={onAddCategory}
              className="rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 transition hover:bg-emerald-100"
            >
              {t("plan.addCategory")}
            </button>
          </div>
          {expenseRows.length > 0 ? (
            <PlanComparisonTable
              comparison={comparison}
              currency={currency}
              rows={expenseRows}
              initialOpenCategoryId={openCategoryId}
              categoryPlans={categoryPlans}
              onCategoryPlanChange={onCategoryPlanChange}
            />
          ) : (
            <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
              {t("plan.monthNoExpenseInRange")}
            </p>
          )}
        </div>

        {expenseRows.length > 0 ? (
          <div className="space-y-1 rounded-2xl bg-slate-50 px-4 py-3 text-sm">
            <p className="text-slate-600">
              {t("plan.monthCategoriesSum")}{" "}
              <span className="font-semibold text-slate-900">
                {formatCurrency(allocatedExpenses, currency)}
              </span>
            </p>
            <p
              className={
                remainingIncome < 0
                  ? "font-medium text-red-600"
                  : "font-medium text-emerald-700"
              }
            >
              {t("plan.remainingIncome", {
                amount: formatCurrency(remainingIncome, currency),
              })}
            </p>
          </div>
        ) : null}

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("plan.notesLabel")}</span>
          <textarea
            value={notes}
            onChange={(event) => onNotesChange(event.target.value)}
            rows={3}
            placeholder={t("plan.notesPlaceholder")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>
      </div>
    </>
  );
}
