import { describe, expect, it } from "vitest";
import {
  buildAccountsCashflowComparison,
  buildAccountsCashflowRows,
  projectOpeningThroughPeriods,
} from "@/lib/plan/accounts-cashflow";

describe("accounts cashflow", () => {
  it("chains opening/closing and reports funding need when balance goes negative", () => {
    const rows = buildAccountsCashflowRows(
      [
        {
          label: "نوفمبر",
          start: "2026-11-01",
          end: "2026-11-30",
          income: 19000,
          expense: 15000,
        },
        {
          label: "ديسمبر",
          start: "2026-12-01",
          end: "2026-12-31",
          income: 19000,
          expense: 25000,
        },
      ],
      2000,
    );

    expect(rows[0]).toMatchObject({
      opening: 2000,
      net: 4000,
      closing: 6000,
      periodDeficit: 0,
      fundingNeed: 0,
      cumulativeNet: 4000,
    });
    expect(rows[1]).toMatchObject({
      opening: 6000,
      net: -6000,
      closing: 0,
      periodDeficit: 6000,
      fundingNeed: 0,
      cumulativeNet: -2000,
    });
  });

  it("shows how much is needed to cover a shortfall below zero", () => {
    const rows = buildAccountsCashflowRows(
      [
        {
          label: "ديسمبر",
          start: "2026-12-01",
          end: "2026-12-31",
          income: 19000,
          expense: 22350,
        },
      ],
      1000,
    );

    expect(rows[0]).toMatchObject({
      opening: 1000,
      net: -3350,
      closing: -2350,
      periodDeficit: 3350,
      fundingNeed: 2350,
      cumulativeNet: -3350,
    });
  });

  it("projects opening across skipped months", () => {
    const opening = projectOpeningThroughPeriods(
      [
        {
          label: "نوفمبر",
          start: "2026-11-01",
          end: "2026-11-30",
          income: 1000,
          expense: 0,
        },
      ],
      500,
    );

    expect(opening).toBe(1500);
  });

  it("compares plan vs actual with separate cumulative nets", () => {
    const rows = buildAccountsCashflowComparison(
      [
        {
          label: "ديسمبر",
          start: "2026-12-01",
          end: "2026-12-31",
          income: 19000,
          expense: 22000,
        },
        {
          label: "يناير",
          start: "2027-01-01",
          end: "2027-01-31",
          income: 19000,
          expense: 15000,
        },
      ],
      5000,
      [{ start: "2026-12-01", income: 17695, expense: 14458 }],
    );

    expect(rows[0].plan).toMatchObject({
      opening: 5000,
      income: 19000,
      expense: 22000,
      net: -3000,
      closing: 2000,
      cumulativeNet: -3000,
    });
    expect(rows[0].actual).toMatchObject({
      opening: 5000,
      income: 17695,
      expense: 14458,
      net: 3237,
      closing: 8237,
      cumulativeNet: 3237,
    });
    expect(rows[1].plan).toMatchObject({
      opening: 2000,
      net: 4000,
      closing: 6000,
      cumulativeNet: 1000,
    });
    expect(rows[1].actual).toMatchObject({
      opening: 8237,
      income: 19000,
      expense: 15000,
      net: 4000,
      closing: 12237,
      cumulativeNet: 7237,
    });
  });
});
