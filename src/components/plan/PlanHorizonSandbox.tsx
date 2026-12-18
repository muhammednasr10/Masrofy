"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import AccountsCashflowRow from "@/components/plan/overview/AccountsCashflowRow";
import PlanOverviewControls from "@/components/plan/overview/PlanOverviewControls";
import { PlanOverviewEmptyState } from "@/components/plan/overview/PlanOverviewPeriodTable";
import { usePlanOverviewRange } from "@/components/plan/overview/usePlanOverviewRange";
import type { PlanOverviewPanelProps } from "@/components/plan/overview/planOverviewProps";
import {
  buildAccountsCashflowComparison,
  projectOpeningThroughPeriods,
} from "@/lib/plan/accounts-cashflow";
import { buildPlanOverviewPeriodRows } from "@/lib/plan/overview-rates";
import {
  overviewPeriodKey,
  parseMoneyInput,
  type PeriodOverride,
} from "@/lib/plan/overview-sandbox";
import { formatCurrency } from "@/lib/utils/format";

export default function PlanHorizonSandbox({
  currency,
  categories,
  lines,
  plannedMonthlyIncome,
  initialRangeStart,
  currentMonthStart,
  openingBalance,
  currentMonthPlannedIncome,
  currentMonthPlannedExpense,
  actualMonthIncome,
  actualMonthExpense,
}: PlanOverviewPanelProps & {
  openingBalance: number;
  currentMonthPlannedIncome?: number;
  currentMonthPlannedExpense?: number;
}) {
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
  const [sandboxMode, setSandboxMode] = useState(false);
  const [overrides, setOverrides] = useState<Record<string, PeriodOverride>>({});

  useEffect(() => {
    if (view !== "monthly") {
      setView("monthly");
    }
  }, [setView, view]);

  useEffect(() => {
    if (rangeStart < currentMonthStart) {
      setRangeStart(currentMonthStart);
    }
  }, [currentMonthStart, rangeStart, setRangeStart]);

  const baseRows = useMemo(() => {
    if (!rangeReady) {
      return [];
    }

    const rows = buildPlanOverviewPeriodRows({
      categories,
      lines,
      plannedMonthlyIncome,
      view: "monthly",
      rangeStart,
      rangeEnd,
    });

    return rows.map((row) => {
      if (
        row.start !== currentMonthStart ||
        currentMonthPlannedIncome == null ||
        currentMonthPlannedExpense == null
      ) {
        return row;
      }

      return {
        ...row,
        income: currentMonthPlannedIncome,
        expense: currentMonthPlannedExpense,
        difference: currentMonthPlannedIncome - currentMonthPlannedExpense,
      };
    });
  }, [
    categories,
    currentMonthPlannedExpense,
    currentMonthPlannedIncome,
    currentMonthStart,
    lines,
    plannedMonthlyIncome,
    rangeEnd,
    rangeReady,
    rangeStart,
  ]);

  useEffect(() => {
    setOverrides({});
  }, [rangeStart, rangeEnd]);

  const editedPeriods = useMemo(
    () =>
      baseRows.map((row) => {
        const override = sandboxMode ? overrides[overviewPeriodKey(row)] : undefined;
        return {
          label: row.label,
          start: row.start,
          end: row.end,
          income: override ? override.income : row.income,
          expense: override ? override.expense : row.expense,
        };
      }),
    [baseRows, overrides, sandboxMode],
  );

  const openingForRange = useMemo(() => {
    if (!rangeReady || editedPeriods.length === 0) {
      return openingBalance;
    }

    if (rangeStart <= currentMonthStart) {
      return openingBalance;
    }

    const bridge = buildPlanOverviewPeriodRows({
      categories,
      lines,
      plannedMonthlyIncome,
      view: "monthly",
      rangeStart: currentMonthStart,
      rangeEnd: rangeStart,
    }).filter((row) => row.end < rangeStart);

    const bridged = bridge.map((row) => {
      if (
        row.start === currentMonthStart &&
        currentMonthPlannedIncome != null &&
        currentMonthPlannedExpense != null
      ) {
        return {
          label: row.label,
          start: row.start,
          end: row.end,
          income: currentMonthPlannedIncome,
          expense: currentMonthPlannedExpense,
        };
      }

      return {
        label: row.label,
        start: row.start,
        end: row.end,
        income: row.income,
        expense: row.expense,
      };
    });

    return projectOpeningThroughPeriods(bridged, openingBalance);
  }, [
    categories,
    currentMonthPlannedExpense,
    currentMonthPlannedIncome,
    currentMonthStart,
    editedPeriods.length,
    lines,
    openingBalance,
    plannedMonthlyIncome,
    rangeEnd,
    rangeReady,
    rangeStart,
  ]);

  const actualPeriods = useMemo(() => {
    if (rangeStart > currentMonthStart || rangeEnd < currentMonthStart) {
      return [];
    }

    return [
      {
        start: currentMonthStart,
        income: actualMonthIncome,
        expense: actualMonthExpense,
      },
    ];
  }, [
    actualMonthExpense,
    actualMonthIncome,
    currentMonthStart,
    rangeEnd,
    rangeStart,
  ]);

  const rows = useMemo(
    () =>
      buildAccountsCashflowComparison(editedPeriods, openingForRange, actualPeriods),
    [actualPeriods, editedPeriods, openingForRange],
  );

  const finalClosing = rows.at(-1)?.plan.closing;
  const finalActualClosing = rows.at(-1)?.actual?.closing;

  function enterSandbox() {
    setOverrides({});
    setSandboxMode(true);
  }

  function exitSandbox() {
    setOverrides({});
    setSandboxMode(false);
  }

  function updatePeriod(start: string, end: string, field: "income" | "expense", raw: string) {
    if (!sandboxMode) {
      return;
    }

    const value = parseMoneyInput(raw);
    const key = `${start}:${end}`;
    const base = baseRows.find((item) => overviewPeriodKey(item) === key);

    if (!base) {
      return;
    }

    setOverrides((prev) => {
      const current = prev[key] ?? { income: base.income, expense: base.expense };
      return {
        ...prev,
        [key]: {
          ...current,
          [field]: value,
        },
      };
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-2">
          <h2 className="text-xl font-semibold text-slate-900">{t("plan.tabs.accounts")}</h2>
          <p className="text-sm text-slate-500">
            {sandboxMode
              ? t("plan.sandboxDescActive")
              : t("plan.sandboxDescIdle")}
          </p>
        </div>
        {sandboxMode ? (
          <button
            type="button"
            onClick={exitSandbox}
            className="rounded-2xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-medium text-amber-900 transition hover:bg-amber-100"
          >
            {t("plan.sandboxExit")}
          </button>
        ) : (
          <button
            type="button"
            onClick={enterSandbox}
            className="rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700"
          >
            {t("plan.sandboxEnter")}
          </button>
        )}
      </div>

      {sandboxMode ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {t("plan.sandboxBanner")}
        </div>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {t("plan.rangeOpeningBalance")}
          <span className="mt-1 block text-lg font-semibold text-slate-900">
            {formatCurrency(openingForRange, currency)}
          </span>
        </div>
        <div className="rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {t("plan.rangeExpectedClosing")}
          <span className="mt-1 block space-y-0.5 text-lg font-semibold">
            <span
              className={`block ${(finalClosing ?? 0) >= 0 ? "text-emerald-800" : "text-red-700"}`}
            >
              {finalClosing == null ? "—" : formatCurrency(finalClosing, currency)}
            </span>
            <span
              className={`block text-base ${
                finalActualClosing == null
                  ? "text-slate-400"
                  : finalActualClosing >= 0
                    ? "text-emerald-800"
                    : "text-red-700"
              }`}
            >
              {finalActualClosing == null
                ? "—"
                : formatCurrency(finalActualClosing, currency)}
            </span>
          </span>
        </div>
      </div>

      <PlanOverviewControls
        view="monthly"
        rangeStart={rangeStart}
        rangeEnd={rangeEnd}
        onViewChange={setView}
        onRangeStartChange={setRangeStart}
        onRangeEndChange={setRangeEnd}
        hideViewSwitch
        minRangeStart={currentMonthStart}
      />

      {!rangeReady ? (
        <PlanOverviewEmptyState message={t("plan.horizonBadRange")} />
      ) : rows.length === 0 ? (
        <PlanOverviewEmptyState message={t("plan.horizonEmptyMonths")} />
      ) : (
        <div className="rounded-2xl border border-slate-100 md:x-scroll md:overflow-x-auto">
          <table className="stack-table w-full text-sm md:min-w-[64rem]">
            <thead>
              <tr className="border-b-2 border-slate-300 bg-slate-50 text-slate-500">
                <th className="px-4 py-3 text-center font-medium">{t("plan.colMonth")}</th>
                <th className="w-14 px-2 py-3 text-center font-medium"> </th>
                <th className="px-4 py-3 text-center font-medium">{t("plan.colMonthStart")}</th>
                <th className="px-4 py-3 text-center font-medium">{t("common.income")}</th>
                <th className="px-4 py-3 text-center font-medium">{t("plan.colExpense")}</th>
                <th className="px-4 py-3 text-center font-medium">{t("plan.colMonthNet")}</th>
                <th className="px-4 py-3 text-center font-medium">
                  {t("plan.colExpectedMonthEnd")}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <AccountsCashflowRow
                  key={`${row.start}:${row.end}`}
                  row={row}
                  currency={currency}
                  editable={sandboxMode}
                  onIncomeChange={(value) => updatePeriod(row.start, row.end, "income", value)}
                  onExpenseChange={(value) => updatePeriod(row.start, row.end, "expense", value)}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
