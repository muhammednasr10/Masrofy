import { describe, expect, it } from "vitest";
import {
  emptyExpenseTransactionForm,
  mergeDebtAndCustodyPartyNames,
  nextExpenseTypeSelection,
} from "@/lib/expenses/transaction-form-state";
import type { Category, Wallet } from "@/lib/types/database";

const categories = [{ id: "c1", name: "Food" } as Category];
const wallets = [
  { id: "w2", name: "Cash", is_default: false } as Wallet,
  { id: "w1", name: "Bank", is_default: true } as Wallet,
];

describe("expenses/transaction-form-state", () => {
  it("resets to the default wallet and first category", () => {
    const form = emptyExpenseTransactionForm(categories, wallets, new Date("2026-03-15T12:00:00Z"));
    expect(form).toMatchObject({
      amount: "",
      categoryId: "c1",
      walletId: "w1",
      type: "expense",
      transactionDate: "2026-03-15",
      editingTransactionId: null,
    });
  });

  it("keeps category when switching to income and fills it for expense", () => {
    expect(nextExpenseTypeSelection("income", "c1", categories)).toEqual({
      type: "income",
      categoryId: "c1",
    });
    expect(nextExpenseTypeSelection("expense", "", categories)).toEqual({
      type: "expense",
      categoryId: "c1",
    });
  });

  it("merges debt and custody party names", () => {
    expect(
      mergeDebtAndCustodyPartyNames([{ name: "Ali" }, { name: "Sara" }], [
        { person_name: "Ali" },
        { person_name: "Omar" },
      ]),
    ).toEqual(["Ali", "Omar", "Sara"]);
  });
});
