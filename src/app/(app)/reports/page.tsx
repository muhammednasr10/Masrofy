"use client";

import { useState } from "react";
import CategoryBreakdownReport from "@/components/reports/CategoryBreakdownReport";
import InvestmentSnapshotReport from "@/components/reports/InvestmentSnapshotReport";
import MonthlyTrendReport from "@/components/reports/MonthlyTrendReport";
import ReportSection from "@/components/reports/ReportSection";
import WalletActivityReport from "@/components/reports/WalletActivityReport";
import WalletBalancesReport from "@/components/reports/WalletBalancesReport";
import YearlyOverviewReport from "@/components/reports/YearlyOverviewReport";
import ExpensesSummaryCard from "@/components/expenses/ExpensesSummaryCard";
import PlanComparisonTable from "@/components/plan/PlanComparisonTable";
import PlanOverviewCards from "@/components/plan/PlanOverviewCards";
import InvestmentsSummaryCard from "@/components/investments/InvestmentsSummaryCard";
import WalletReconciliationHistory from "@/components/wallets/WalletReconciliationHistory";
import WalletsSummaryCard from "@/components/wallets/WalletsSummaryCard";
import { FeedbackBanner } from "@/components/ui/FeedbackBanner";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PageLoading from "@/components/ui/PageLoading";
import { useReportsPage } from "@/hooks/useReportsPage";
import {
  readReportsShowAdvanced,
  shouldShowReportsAdvanced,
  writeReportsShowAdvanced,
} from "@/lib/reports/advanced-disclosure";

export default function ReportsPage() {
  const t = useTranslations();
  const {
    loading,
    error,
    currency,
    planYear,
    monthSummary,
    walletActivity,
    planComparison,
    recentTrend,
    yearlyOverview,
    portfolioSummary,
    walletBalances,
    investmentSummary,
    profitEntriesTotal,
    reconciliations,
  } = useReportsPage();
  const [showAdvanced, setShowAdvanced] = useState(() => readReportsShowAdvanced());
  const advancedVisible = shouldShowReportsAdvanced(showAdvanced);

  const primaryLinks = [
    { href: "#cash-flow", label: t("reports.navCashFlow") },
    { href: "#categories", label: t("reports.navCategories") },
    { href: "#wallets-activity", label: t("reports.navWallets") },
    { href: "#plan", label: t("reports.navPlan") },
  ];
  const advancedLinks = [
    { href: "#trend", label: t("reports.navTrend") },
    { href: "#year", label: t("reports.navYear") },
    { href: "#wealth", label: t("reports.navWealth") },
    { href: "#investments", label: t("reports.navInvestments") },
    { href: "#reconciliation", label: t("reports.navReconciliation") },
  ];
  const reportLinks = advancedVisible ? [...primaryLinks, ...advancedLinks] : primaryLinks;

  if (loading) {
    return <PageLoading label={t("reports.loading")} />;
  }

  return (
    <div className="space-y-6">
      <div data-tour="reports-heading">
        <p className="text-sm text-emerald-700">{t("reports.eyebrow")}</p>
        <h1 className="text-2xl font-semibold text-slate-900 sm:text-3xl">{t("reports.title")}</h1>
        <p className="mt-1 text-sm text-slate-500">{t("reports.subtitle")}</p>
      </div>

      <FeedbackBanner error={error} message={null} />

      <nav className="x-scroll flex max-w-full gap-2 pb-1">
        {reportLinks.map((link) => (
          <a
            key={link.href}
            href={link.href}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-4 py-2 text-sm text-slate-700 transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700"
          >
            {link.label}
          </a>
        ))}
      </nav>

      <div className="space-y-6">
        <ReportSection
          id="cash-flow"
          title={t("reports.cashFlowTitle")}
          description={t("reports.cashFlowDesc")}
        >
          <ExpensesSummaryCard
            totalExpenses={monthSummary.totalExpenses}
            totalIncome={monthSummary.totalIncome}
            balance={monthSummary.balance}
            currency={currency}
          />
        </ReportSection>

        <ReportSection
          id="categories"
          title={t("reports.categoriesTitle")}
          description={t("reports.categoriesDesc")}
          summaryFirst
        >
          <CategoryBreakdownReport summary={monthSummary} currency={currency} />
        </ReportSection>

        <ReportSection
          id="wallets-activity"
          title={t("reports.walletsTitle")}
          description={t("reports.walletsDesc")}
          summaryFirst
        >
          <WalletActivityReport rows={walletActivity} currency={currency} />
        </ReportSection>

        <ReportSection
          id="plan"
          title={t("reports.planTitle")}
          description={t("reports.planDesc")}
          summaryFirst
        >
          <div className="space-y-6">
            <PlanOverviewCards comparison={planComparison} currency={currency} />
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">{t("reports.planIncome")}</h3>
              <PlanComparisonTable
                comparison={planComparison}
                currency={currency}
                rows={planComparison.incomeRows}
                earnTone
              />
            </div>
            <div className="space-y-3">
              <h3 className="text-lg font-semibold text-slate-900">{t("reports.planExpenses")}</h3>
              <PlanComparisonTable comparison={planComparison} currency={currency} />
            </div>
          </div>
        </ReportSection>

        {advancedVisible ? (
          <>
            <ReportSection
              id="trend"
              title={t("reports.trendTitle")}
              description={t("reports.trendDesc")}
              summaryFirst
            >
              <MonthlyTrendReport rows={recentTrend} currency={currency} />
            </ReportSection>

            <ReportSection
              id="year"
              title={t("reports.yearTitle", { year: String(planYear) })}
              description={t("reports.yearDesc")}
              summaryFirst
            >
              <YearlyOverviewReport overview={yearlyOverview} currency={currency} />
            </ReportSection>

            <ReportSection
              id="wealth"
              title={t("reports.wealthTitle")}
              description={t("reports.wealthDesc")}
              summaryFirst
            >
              <div className="space-y-6">
                <WalletsSummaryCard summary={portfolioSummary} currency={currency} />
                <WalletBalancesReport balances={walletBalances.balances} currency={currency} />
              </div>
            </ReportSection>

            <ReportSection
              id="investments"
              title={t("reports.investmentsTitle")}
              description={t("reports.investmentsDesc")}
              summaryFirst
            >
              <div className="space-y-6">
                <InvestmentsSummaryCard
                  totalCostBasis={investmentSummary.totalCostBasis}
                  totalCurrentValue={investmentSummary.totalCurrentValue}
                  totalProfit={investmentSummary.totalProfit}
                  totalReturnPercent={investmentSummary.totalReturnPercent}
                  currency={currency}
                />
                <InvestmentSnapshotReport
                  summary={investmentSummary}
                  currency={currency}
                  profitEntriesTotal={profitEntriesTotal}
                />
              </div>
            </ReportSection>

            <ReportSection
              id="reconciliation"
              title={t("reports.reconciliationTitle")}
              description={t("reports.reconciliationDesc")}
              summaryFirst
            >
              <WalletReconciliationHistory reconciliations={reconciliations} currency={currency} />
            </ReportSection>
          </>
        ) : null}

        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              const next = !showAdvanced;
              setShowAdvanced(next);
              writeReportsShowAdvanced(next);
            }}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {advancedVisible ? t("reports.hideAdvanced") : t("reports.showAdvanced")}
          </button>
        </div>
      </div>
    </div>
  );
}
