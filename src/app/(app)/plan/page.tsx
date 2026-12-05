"use client";

import { useState } from "react";
import FullPlanPanel from "@/components/plan/FullPlanPanel";
import PlanHorizonSandbox from "@/components/plan/PlanHorizonSandbox";
import PlanMonthPanel from "@/components/plan/PlanMonthPanel";
import PlanOverviewCards from "@/components/plan/PlanOverviewCards";
import PlanWealthForecast from "@/components/plan/PlanWealthForecast";
import CategoryFormModal from "@/components/categories/CategoryFormModal";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { getParentCategories } from "@/lib/categories/hierarchy";
import { isExpenseCategory } from "@/lib/categories/flow";
import { filterMonthComparisonExpenseRows } from "@/lib/plan/horizon-visibility";
import { useSearchParams } from "@/lib/router/navigation";
import { usePlanPage } from "@/hooks/usePlanPage";

type PlanTab = "accounts" | "month" | "horizon";

const PLAN_TABS: Array<{ id: PlanTab; label: string }> = [
  { id: "month", label: "الشهر" },
  { id: "horizon", label: "وضع الخطة" },
  { id: "accounts", label: "حسابات" },
];

export default function PlanPage() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const openCategoryId = searchParams.get("category");
  const {
    loading,
    monthSaveStatus,
    error,
    message,
    currency,
    planYear,
    comparison,
    monthOverrides,
    wealthForecast,
    categories,
    plannedIncome,
    categoryPlans,
    notes,
    horizonLines,
    horizonSaveStatus,
    wallets,
    monthStart,
    monthEnd,
    setPlannedIncome,
    handleCategoryPlanChange,
    setNotes,
    categoryForm,
    setHorizonLine,
  } = usePlanPage();
  const [planTab, setPlanTab] = useState<PlanTab>("month");

  if (loading) {
    return <p className="text-sm text-slate-500">{t("plan.loading")}</p>;
  }

  const monthExpenseRows = filterMonthComparisonExpenseRows(
    comparison.expenseRows,
    categories,
    horizonLines,
    monthStart,
    monthEnd,
  );
  const monthExpenseParentIds = new Set(monthExpenseRows.map((row) => row.categoryId));
  const plannedIncomeAmount = Number(plannedIncome) || 0;
  const allocatedExpenses = getParentCategories(categories)
    .filter(
      (category) =>
        isExpenseCategory(category) && monthExpenseParentIds.has(category.id),
    )
    .reduce((total, category) => total + (Number(categoryPlans[category.id]) || 0), 0);
  const remainingIncome = plannedIncomeAmount - allocatedExpenses;

  const overviewProps = {
    currency,
    categories,
    lines: horizonLines,
    plannedMonthlyIncome: plannedIncomeAmount,
    initialRangeStart: monthStart,
    currentMonthStart: monthStart,
    actualMonthIncome: comparison.income.actual,
    actualMonthExpense: comparison.expenses.actual,
  };
  const accountsProps = {
    ...overviewProps,
    openingBalance: wealthForecast.monthStart,
    currentMonthPlannedIncome: plannedIncomeAmount,
    currentMonthPlannedExpense: allocatedExpenses,
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 data-tour="plan-heading" className="text-2xl font-semibold text-slate-900">
          {t("nav.plan")}
        </h1>
        <p className="mt-1 text-sm text-slate-500">{t("guide.setup.steps.plan.body")}</p>
      </div>

      <FeedbackBanner error={error} message={message} />

      <PlanOverviewCards comparison={comparison} currency={currency} />

      <PlanWealthForecast
        monthStart={wealthForecast.monthStart}
        expectedMonthEnd={wealthForecast.expectedMonthEnd}
        expectedYearEnd={wealthForecast.expectedYearEnd}
        monthsLeftInYear={wealthForecast.monthsLeftInYear}
        planYear={planYear}
        yearForecastSource={wealthForecast.yearForecastSource}
        currency={currency}
      />

      <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
        <div className="flex flex-wrap gap-2">
          {PLAN_TABS.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setPlanTab(tab.id)}
              className={`rounded-2xl px-4 py-2 text-sm font-medium transition ${
                planTab === tab.id
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-100 text-slate-700 hover:bg-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {planTab === "accounts" ? (
          <div className="mt-6">
            <PlanHorizonSandbox {...accountsProps} />
          </div>
        ) : null}

        {planTab === "horizon" ? (
          <div className="mt-6">
            <FullPlanPanel
              currency={currency}
              categories={categories}
              lines={horizonLines}
              wallets={wallets}
              saveStatus={horizonSaveStatus}
              monthStart={monthStart}
              monthEnd={monthEnd}
              monthOverrides={monthOverrides}
              onLineChange={setHorizonLine}
              onAddCategory={() => categoryForm.openForm()}
            />
          </div>
        ) : null}

        {planTab === "month" ? (
          <PlanMonthPanel
            currency={currency}
            comparison={comparison}
            incomeRows={comparison.incomeRows}
            expenseRows={monthExpenseRows}
            plannedIncome={plannedIncome}
            categoryPlans={categoryPlans}
            notes={notes}
            saveStatus={monthSaveStatus}
            allocatedExpenses={allocatedExpenses}
            remainingIncome={remainingIncome}
            openCategoryId={openCategoryId}
            onPlannedIncomeChange={setPlannedIncome}
            onCategoryPlanChange={handleCategoryPlanChange}
            onNotesChange={setNotes}
            onAddCategory={() => categoryForm.openForm()}
          />
        ) : null}
      </section>

      {categoryForm.form ? (
        <CategoryFormModal
          form={categoryForm.form}
          categories={categories}
          submitting={categoryForm.submitting}
          error={categoryForm.error}
          onChange={categoryForm.setForm}
          onSubmit={categoryForm.handleSubmit}
          onClose={categoryForm.closeForm}
        />
      ) : null}
    </div>
  );
}
