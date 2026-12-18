import { describe, expect, it } from "vitest";
import { buildWeeklyDigest, getCurrentWeekRange } from "@/lib/dashboard/weekly-digest";

describe("weekly digest", () => {
  it("sums only current-week expense and income rows", () => {
    const { weekStart, weekEnd } = getCurrentWeekRange(new Date("2026-03-18T12:00:00Z"));
    const digest = buildWeeklyDigest(
      [
        {
          type: "expense",
          amount: 100,
          transaction_date: weekStart,
          category_id: "food",
          categories: { name: "طعام" },
        },
        {
          type: "expense",
          amount: 50,
          transaction_date: weekStart,
          category_id: "food",
          categories: { name: "طعام" },
        },
        {
          type: "income",
          amount: 1000,
          transaction_date: weekEnd,
          category_id: "salary",
          categories: { name: "راتب" },
        },
        {
          type: "expense",
          amount: 999,
          transaction_date: "2020-01-01",
          category_id: "food",
          categories: { name: "طعام" },
        },
      ],
      new Date("2026-03-18T12:00:00Z"),
    );

    expect(digest.expenseTotal).toBe(150);
    expect(digest.incomeTotal).toBe(1000);
    expect(digest.transactionCount).toBe(3);
    expect(digest.topCategoryName).toBe("طعام");
  });
});
