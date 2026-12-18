import { describe, expect, it } from "vitest";
import { transactionListLowerBound } from "@/lib/transactions/query-bounds";

describe("transactionListLowerBound", () => {
  it("uses the rolling history floor for recent months", () => {
    const bound = transactionListLowerBound("2026-03-01", new Date(2026, 2, 15), 18);
    expect(bound).toBe("2024-09-15");
  });

  it("extends earlier when the selected month is older than the floor", () => {
    const bound = transactionListLowerBound("2020-01-01", new Date(2026, 2, 15), 18);
    expect(bound).toBe("2020-01-01");
  });
});
