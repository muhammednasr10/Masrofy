import { describe, expect, it } from "vitest";
import { getCreditTransactionHintKey, getSelectedWalletSnapshot } from "@/lib/expenses/display";
import { makeWallet } from "@/test/factories";

describe("getCreditTransactionHintKey", () => {
  it("returns expense and income keys", () => {
    expect(getCreditTransactionHintKey("expense")).toBe("expenses.creditHintExpense");
    expect(getCreditTransactionHintKey("income")).toBe("expenses.creditHintIncome");
  });
});

describe("getSelectedWalletSnapshot", () => {
  it("computes personal available after custody", () => {
    const wallet = makeWallet({ id: "cash", opening_balance: 500 });
    const snapshot = getSelectedWalletSnapshot([wallet], "cash", [], 120);

    expect(snapshot?.balance).toBe(500);
    expect(snapshot?.custodyTotal).toBe(120);
    expect(snapshot?.personalAvailable).toBe(380);
    expect(snapshot?.isCredit).toBe(false);
  });
});
