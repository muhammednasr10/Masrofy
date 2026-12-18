import { describe, expect, it } from "vitest";
import {
  buildRecurringPayload,
  buildRecurringUpdatePayload,
  emptyRecurringForm,
  recurringToFormState,
} from "@/lib/recurring/form";
import type { RecurringTransaction } from "@/lib/types/database";

describe("recurring/form", () => {
  it("builds an empty form with defaults", () => {
    const form = emptyRecurringForm("w1", "c1", "2026-03-01");
    expect(form).toMatchObject({
      walletId: "w1",
      categoryId: "c1",
      startDate: "2026-03-01",
      frequency: "monthly",
      type: "expense",
    });
  });

  it("builds insert payload from the form", () => {
    const form = {
      ...emptyRecurringForm("w1", "c1", "2026-03-01"),
      title: "Rent",
      amount: "1200",
    };
    expect(buildRecurringPayload(form)).toMatchObject({
      title: "Rent",
      wallet_id: "w1",
      category_id: "c1",
      amount: 1200,
      next_due_date: "2026-03-01",
      is_active: true,
    });
  });

  it("maps a recurring row back into form state", () => {
    const recurring = {
      id: "r1",
      title: "Salary",
      wallet_id: "w2",
      category_id: null,
      amount: 5000,
      type: "income",
      note: null,
      frequency: "monthly",
      next_due_date: "2026-04-01",
      end_date: null,
    } as RecurringTransaction;

    expect(recurringToFormState(recurring)).toMatchObject({
      title: "Salary",
      walletId: "w2",
      categoryId: "",
      amount: "5000",
      type: "income",
      startDate: "2026-04-01",
    });
  });

  it("builds update payload without forcing is_active", () => {
    const form = {
      ...emptyRecurringForm("w1", "c1", "2026-05-10"),
      title: "Internet",
      amount: "300",
    };
    expect(buildRecurringUpdatePayload(form)).toMatchObject({
      title: "Internet",
      next_due_date: "2026-05-10",
    });
    expect(buildRecurringUpdatePayload(form)).not.toHaveProperty("is_active");
  });
});
