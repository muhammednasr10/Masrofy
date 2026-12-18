import { describe, expect, it } from "vitest";
import { buildAddExpenseHref, readAddExpensePrefill } from "@/lib/expenses/navigation";
import { buildDueExpenseHref } from "@/lib/notifications/due";

describe("add expense navigation", () => {
  it("builds and reads prefill query params", () => {
    const href = buildAddExpenseHref({
      amount: "120",
      categoryId: "food",
      note: "أوبر",
      transactionDate: "2026-03-01",
    });
    expect(href).toContain("add=1");
    expect(href).toContain("amount=120");

    const params = new URLSearchParams(href.split("?")[1]);
    expect(readAddExpensePrefill(params)).toEqual({
      amount: "120",
      categoryId: "food",
      note: "أوبر",
      transactionDate: "2026-03-01",
    });
  });
});

describe("due expense href", () => {
  it("prefills recurring amount and title", () => {
    const href = buildDueExpenseHref({
      id: "r1",
      amount: 50,
      category_id: "transport",
      title: "أوبر",
      next_due_date: "2026-03-18",
      type: "expense",
    } as never);
    expect(href).toContain("amount=50");
    expect(href).toContain("category=transport");
  });
});
