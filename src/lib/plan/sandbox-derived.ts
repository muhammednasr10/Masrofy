import {
  buildAccountsCashflowComparison,
  projectOpeningThroughPeriods,
  type AccountsActualPeriod,
} from "@/lib/plan/accounts-cashflow";
import { buildPlanOverviewPeriodRows } from "@/lib/plan/overview-rates";
import {
  overviewPeriodKey,
  parseMoneyInput,
  type PeriodOverride,
} from "@/lib/plan/overview-sandbox";
import type { OverviewPeriodRow, PlanOverviewSource } from "@/lib/plan/overview-types";

type SandboxRangeInput = Pick<
  PlanOverviewSource,
  "categories" | "lines" | "plannedMonthlyIncome" | "currentMonthStart"
> & {
  rangeReady: boolean;
  rangeStart: string;
  rangeEnd: string;
  currentMonthPlannedIncome?: number;
  currentMonthPlannedExpense?: number;
};

export function buildSandboxBaseRows(input: SandboxRangeInput): OverviewPeriodRow[] {
  if (!input.rangeReady) {
    return [];
  }

  const rows = buildPlanOverviewPeriodRows({
    categories: input.categories,
    lines: input.lines,
    plannedMonthlyIncome: input.plannedMonthlyIncome,
    view: "monthly",
    rangeStart: input.rangeStart,
    rangeEnd: input.rangeEnd,
  });

  return rows.map((row) => {
    if (
      row.start !== input.currentMonthStart ||
      input.currentMonthPlannedIncome == null ||
      input.currentMonthPlannedExpense == null
    ) {
      return row;
    }

    return {
      ...row,
      income: input.currentMonthPlannedIncome,
      expense: input.currentMonthPlannedExpense,
      difference: input.currentMonthPlannedIncome - input.currentMonthPlannedExpense,
    };
  });
}

export function buildSandboxEditedPeriods(
  baseRows: OverviewPeriodRow[],
  overrides: Record<string, PeriodOverride>,
  sandboxMode: boolean,
) {
  return baseRows.map((row) => {
    const override = sandboxMode ? overrides[overviewPeriodKey(row)] : undefined;
    return {
      label: row.label,
      start: row.start,
      end: row.end,
      income: override ? override.income : row.income,
      expense: override ? override.expense : row.expense,
    };
  });
}

export function resolveSandboxOpening(input: {
  rangeReady: boolean;
  editedPeriodCount: number;
  rangeStart: string;
  currentMonthStart: string;
  openingBalance: number;
  categories: PlanOverviewSource["categories"];
  lines: PlanOverviewSource["lines"];
  plannedMonthlyIncome: number;
  currentMonthPlannedIncome?: number;
  currentMonthPlannedExpense?: number;
}) {
  if (!input.rangeReady || input.editedPeriodCount === 0) {
    return input.openingBalance;
  }

  if (input.rangeStart <= input.currentMonthStart) {
    return input.openingBalance;
  }

  const bridge = buildPlanOverviewPeriodRows({
    categories: input.categories,
    lines: input.lines,
    plannedMonthlyIncome: input.plannedMonthlyIncome,
    view: "monthly",
    rangeStart: input.currentMonthStart,
    rangeEnd: input.rangeStart,
  }).filter((row) => row.end < input.rangeStart);

  const bridged = bridge.map((row) => {
    if (
      row.start === input.currentMonthStart &&
      input.currentMonthPlannedIncome != null &&
      input.currentMonthPlannedExpense != null
    ) {
      return {
        label: row.label,
        start: row.start,
        end: row.end,
        income: input.currentMonthPlannedIncome,
        expense: input.currentMonthPlannedExpense,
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

  return projectOpeningThroughPeriods(bridged, input.openingBalance);
}

export function buildSandboxActualPeriods(input: {
  rangeStart: string;
  rangeEnd: string;
  currentMonthStart: string;
  actualMonthIncome: number;
  actualMonthExpense: number;
}): AccountsActualPeriod[] {
  if (input.rangeStart > input.currentMonthStart || input.rangeEnd < input.currentMonthStart) {
    return [];
  }

  return [
    {
      start: input.currentMonthStart,
      income: input.actualMonthIncome,
      expense: input.actualMonthExpense,
    },
  ];
}

export function buildSandboxCashflowRows(
  editedPeriods: ReturnType<typeof buildSandboxEditedPeriods>,
  openingForRange: number,
  actualPeriods: AccountsActualPeriod[],
) {
  return buildAccountsCashflowComparison(editedPeriods, openingForRange, actualPeriods);
}

export function nextSandboxPeriodOverride(
  baseRows: OverviewPeriodRow[],
  overrides: Record<string, PeriodOverride>,
  start: string,
  end: string,
  field: "income" | "expense",
  raw: string,
): Record<string, PeriodOverride> | null {
  const value = parseMoneyInput(raw);
  const key = `${start}:${end}`;
  const base = baseRows.find((item) => overviewPeriodKey(item) === key);

  if (!base) {
    return null;
  }

  const current = overrides[key] ?? { income: base.income, expense: base.expense };
  return {
    ...overrides,
    [key]: {
      ...current,
      [field]: value,
    },
  };
}
