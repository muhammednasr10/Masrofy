import { describe, expect, it } from "vitest";
import { buildDebtRows, debtToForm, emptyDebtForm, todayKey } from "@/lib/debts/form";
import type { Debt, DebtPayment } from "@/lib/types/database";

describe("debts/form", () => {
  it("builds an empty form for today", () => {
    const form = emptyDebtForm(new Date("2026-03-15T12:00:00Z"));
    expect(form.direction).toBe("i_owe");
    expect(form.openedOn).toBe("2026-03-15");
    expect(todayKey(new Date("2026-03-15T12:00:00Z"))).toBe("2026-03-15");
  });

  it("maps a debt into form state", () => {
    const debt = {
      id: "d1",
      name: "Loan",
      direction: "owed_to_me",
      principal: 500,
      category_id: "c1",
      wallet_id: "w1",
      opened_on: "2026-01-02",
      notes: "note",
    } as Debt;

    expect(debtToForm(debt)).toEqual({
      name: "Loan",
      direction: "owed_to_me",
      principal: "500",
      categoryId: "c1",
      walletId: "w1",
      openedOn: "2026-01-02",
      notes: "note",
    });
  });

  it("builds rows with paid/scheduled/remaining", () => {
    const debts = [
      {
        id: "d1",
        principal: 1000,
      } as Debt,
    ];
    const payments = [
      { debt_id: "d1", amount: 200, paid_on: "2026-03-01" } as DebtPayment,
      { debt_id: "d1", amount: 100, paid_on: "2026-04-01" } as DebtPayment,
    ];

    const [row] = buildDebtRows(debts, payments, "2026-03-15");
    expect(row.paid).toBe(200);
    expect(row.scheduled).toBe(100);
    expect(row.remaining).toBe(800);
    expect(row.room).toBe(700);
  });
});
