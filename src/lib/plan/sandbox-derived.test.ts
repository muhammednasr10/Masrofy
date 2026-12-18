import { describe, expect, it } from "vitest";
import {
  buildSandboxActualPeriods,
  buildSandboxEditedPeriods,
  nextSandboxPeriodOverride,
} from "@/lib/plan/sandbox-derived";
import type { OverviewPeriodRow } from "@/lib/plan/overview-types";

const baseRow = (start: string, end: string, income: number, expense: number): OverviewPeriodRow => ({
  start,
  end,
  label: start,
  income,
  expense,
  difference: income - expense,
  cumulativeDifference: income - expense,
});

describe("sandbox-derived", () => {
  it("applies overrides only in sandbox mode", () => {
    const rows = [baseRow("2026-01-01", "2026-01-31", 100, 40)];
    const overrides = { "2026-01-01:2026-01-31": { income: 200, expense: 50 } };

    expect(buildSandboxEditedPeriods(rows, overrides, false)[0]).toMatchObject({
      income: 100,
      expense: 40,
    });
    expect(buildSandboxEditedPeriods(rows, overrides, true)[0]).toMatchObject({
      income: 200,
      expense: 50,
    });
  });

  it("builds actual periods only when current month is in range", () => {
    expect(
      buildSandboxActualPeriods({
        rangeStart: "2026-02-01",
        rangeEnd: "2026-03-01",
        currentMonthStart: "2026-01-01",
        actualMonthIncome: 10,
        actualMonthExpense: 5,
      }),
    ).toEqual([]);

    expect(
      buildSandboxActualPeriods({
        rangeStart: "2026-01-01",
        rangeEnd: "2026-02-01",
        currentMonthStart: "2026-01-01",
        actualMonthIncome: 10,
        actualMonthExpense: 5,
      }),
    ).toEqual([{ start: "2026-01-01", income: 10, expense: 5 }]);
  });

  it("updates a period override from raw money input", () => {
    const rows = [baseRow("2026-01-01", "2026-01-31", 100, 40)];
    const next = nextSandboxPeriodOverride(rows, {}, "2026-01-01", "2026-01-31", "income", "250");
    expect(next).toEqual({
      "2026-01-01:2026-01-31": { income: 250, expense: 40 },
    });
  });
});
