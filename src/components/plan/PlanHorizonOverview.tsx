"use client";

import OverviewPeriodReadRow from "@/components/plan/overview/OverviewPeriodReadRow";
import PlanOverviewControls from "@/components/plan/overview/PlanOverviewControls";
import PlanOverviewPeriodTable, {
  PlanOverviewEmptyState,
} from "@/components/plan/overview/PlanOverviewPeriodTable";
import type { PlanOverviewPanelProps } from "@/components/plan/overview/planOverviewProps";
import { usePlanOverviewRange } from "@/components/plan/overview/usePlanOverviewRange";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { buildOverviewDisplayRows } from "@/lib/plan/overview-rates";
import { overviewPeriodKey } from "@/lib/plan/overview-sandbox";

export type { PlanOverviewPanelProps as PlanHorizonOverviewProps };

export default function PlanHorizonOverview({
  currency,
  categories,
  lines,
  plannedMonthlyIncome,
  initialRangeStart,
  currentMonthStart,
  actualMonthIncome,
  actualMonthExpense,
}: PlanOverviewPanelProps) {
  const t = useTranslations();
  const {
    view,
    setView,
    rangeStart,
    setRangeStart,
    rangeEnd,
    setRangeEnd,
    rangeReady,
  } = usePlanOverviewRange(initialRangeStart);

  const rows = rangeReady
    ? buildOverviewDisplayRows(
        {
          categories,
          lines,
          plannedMonthlyIncome,
          currentMonthStart,
          actualMonthIncome,
          actualMonthExpense,
        },
        view,
        rangeStart,
        rangeEnd,
      )
    : [];

  return (
    <div className="space-y-6">
      <div className="space-y-2">
        <h2 className="text-xl font-semibold text-slate-900">{t("plan.horizonTitle")}</h2>
        <p className="text-sm text-slate-500">{t("plan.horizonHint")}</p>
      </div>

      <PlanOverviewControls
        view={view}
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        onViewChange={setView}
        onRangeStartChange={setRangeStart}
        onRangeEndChange={setRangeEnd}
      />

      {!rangeReady ? (
        <PlanOverviewEmptyState message={t("plan.horizonBadRange")} />
      ) : rows.length === 0 ? (
        <PlanOverviewEmptyState message={t("plan.horizonEmptyPeriods")} />
      ) : (
        <PlanOverviewPeriodTable view={view}>
          {rows.map((row) => (
            <OverviewPeriodReadRow
              key={overviewPeriodKey(row)}
              row={row}
              currency={currency}
            />
          ))}
        </PlanOverviewPeriodTable>
      )}
    </div>
  );
}
