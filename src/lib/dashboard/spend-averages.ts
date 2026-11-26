import { formatLocalDate, parseLocalDate } from "@/lib/calendar/dates";
import type { PlanComparison } from "@/lib/types/database";

function inclusiveDayCount(startKey: string, endKey: string) {
  const start = parseLocalDate(startKey);
  const end = parseLocalDate(endKey);
  return Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
}

function roundMoney(value: number) {
  return Math.round(value * 100) / 100;
}

export type SpendDailyAverages =
  | { hasPlan: false }
  | {
      hasPlan: true;
      actualDaily: number;
      plannedDaily: number;
      daysElapsed: number;
      daysInMonth: number;
    };

/** Daily actual spend (so far) vs planned daily budget for the plan month. */
export function getSpendDailyAverages(
  comparison: PlanComparison,
  asOf = new Date(),
): SpendDailyAverages {
  if (!comparison.hasPlan || !(comparison.expenses.planned > 0)) {
    return { hasPlan: false };
  }

  const daysInMonth = Math.max(
    1,
    inclusiveDayCount(comparison.monthStart, comparison.monthEnd),
  );
  const asOfKey = formatLocalDate(asOf);
  let elapsedEnd = comparison.monthEnd;

  if (asOfKey < comparison.monthStart) {
    elapsedEnd = comparison.monthStart;
  } else if (asOfKey < comparison.monthEnd) {
    elapsedEnd = asOfKey;
  }

  const daysElapsed = Math.max(1, inclusiveDayCount(comparison.monthStart, elapsedEnd));

  return {
    hasPlan: true,
    actualDaily: roundMoney(comparison.expenses.actual / daysElapsed),
    plannedDaily: roundMoney(comparison.expenses.planned / daysInMonth),
    daysElapsed,
    daysInMonth,
  };
}
