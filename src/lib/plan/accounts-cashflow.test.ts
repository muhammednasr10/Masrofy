import { describe, expect, it } from "vitest";
import {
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
    });
    expect(rows[1]).toMatchObject({
      opening: 6000,
      net: -6000,
      closing: 0,
      periodDeficit: 6000,
      fundingNeed: 0,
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
});
