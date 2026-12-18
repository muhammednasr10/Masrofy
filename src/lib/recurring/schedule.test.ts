import { describe, expect, it } from "vitest";
import {
  advanceRecurringDueDate,
  calculateNextDueDate,
  getDueRecurringTransactions,
  getDueStatusLabel,
  getFrequencyLabel,
  isRecurringDue,
  isRecurringExpired,
  isRecurringOverdue,
} from "@/lib/recurring/schedule";
import type { RecurringTransaction } from "@/lib/types/database";

function recurring(
  overrides: Partial<RecurringTransaction> = {},
): RecurringTransaction {
  return {
    id: "r1",
    user_id: "u1",
    title: "Rent",
    amount: 100,
    type: "expense",
    frequency: "monthly",
    next_due_date: "2026-03-10",
    end_date: null,
    is_active: true,
    wallet_id: "w1",
    category_id: "c1",
    note: null,
    created_at: "2026-01-01",
    updated_at: "2026-01-01",
    ...overrides,
  } as RecurringTransaction;
}

describe("recurring/schedule", () => {
  it("advances due dates by frequency", () => {
    expect(calculateNextDueDate("weekly", "2026-03-01")).toBe("2026-03-08");
    expect(calculateNextDueDate("monthly", "2026-01-31")).toBe("2026-03-03");
    expect(calculateNextDueDate("yearly", "2024-02-29")).toBe("2025-03-01");
  });

  it("detects due, overdue, and expired rows", () => {
    expect(isRecurringDue(recurring({ next_due_date: "2026-03-10" }), "2026-03-10")).toBe(true);
    expect(isRecurringDue(recurring({ is_active: false }), "2026-03-10")).toBe(false);
    expect(
      isRecurringDue(
        recurring({ next_due_date: "2026-03-20", end_date: "2026-03-15" }),
        "2026-03-20",
      ),
    ).toBe(false);
    expect(isRecurringOverdue(recurring({ next_due_date: "2026-03-09" }), "2026-03-10")).toBe(
      true,
    );
    expect(
      isRecurringExpired(recurring({ next_due_date: "2026-04-01", end_date: "2026-03-31" })),
    ).toBe(true);
  });

  it("filters due recurrings and maps status/frequency labels", () => {
    const rows = [
      recurring({ id: "due", next_due_date: "2026-03-10" }),
      recurring({ id: "later", next_due_date: "2026-03-20" }),
      recurring({ id: "off", is_active: false, next_due_date: "2026-03-01" }),
    ];

    expect(getDueRecurringTransactions(rows, "2026-03-10").map((row) => row.id)).toEqual([
      "due",
    ]);
    expect(getDueStatusLabel(recurring({ next_due_date: "2026-03-10" }), "2026-03-10")).toBe(
      "recurring.dueToday",
    );
    expect(getDueStatusLabel(recurring({ next_due_date: "2026-03-09" }), "2026-03-10")).toBe(
      "recurring.overdue",
    );
    expect(getDueStatusLabel(recurring({ next_due_date: "2026-03-11" }), "2026-03-10")).toBe(
      "recurring.upcoming",
    );
    expect(getFrequencyLabel("weekly")).toBe("recurring.weekly");
    expect(getFrequencyLabel("yearly")).toBe("recurring.yearly");
    expect(getFrequencyLabel("monthly")).toBe("recurring.monthly");
  });

  it("advances the next due date for active schedules", () => {
    expect(
      advanceRecurringDueDate(recurring({ frequency: "monthly", next_due_date: "2026-02-15" })),
    ).toBe("2026-03-15");
  });
});
