import { describe, expect, it } from "vitest";
import { getSpendDailyAverages } from "@/lib/dashboard/spend-averages";
import type { PlanComparison } from "@/lib/types/database";

function makeComparison(overrides: Partial<PlanComparison> = {}): PlanComparison {
  return {
    monthLabel: "نوفمبر",
    monthStart: "2026-11-01",
    monthEnd: "2026-11-30",
    hasPlan: true,
    income: { planned: 20000, actual: 0, difference: -20000 },
    expenses: { planned: 9000, actual: 3000, difference: 6000 },
    balance: { planned: 11000, actual: -3000, difference: -14000 },
    expenseRows: [],
    incomeRows: [],
    uncategorizedExpenses: 0,
    ...overrides,
  };
}

describe("getSpendDailyAverages", () => {
  it("returns no plan when the month has no plan", () => {
    expect(
      getSpendDailyAverages(makeComparison({ hasPlan: false }), new Date(2026, 10, 10)),
    ).toEqual({ hasPlan: false });
  });

  it("compares actual daily spend so far with planned daily budget", () => {
    expect(
      getSpendDailyAverages(makeComparison(), new Date(2026, 10, 10)),
    ).toEqual({
      hasPlan: true,
      actualDaily: 300,
      plannedDaily: 300,
      daysElapsed: 10,
      daysInMonth: 30,
    });
  });

  it("uses the full month once the month has ended", () => {
    expect(
      getSpendDailyAverages(
        makeComparison({
          expenses: { planned: 9000, actual: 9000, difference: 0 },
        }),
        new Date(2026, 11, 5),
      ),
    ).toEqual({
      hasPlan: true,
      actualDaily: 300,
      plannedDaily: 300,
      daysElapsed: 30,
      daysInMonth: 30,
    });
  });
});
