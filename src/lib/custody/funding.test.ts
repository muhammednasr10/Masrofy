import { describe, expect, it } from "vitest";
import {
  personalShareFromFunding,
  sumCustodyFunding,
  validateCustodyFunding,
} from "@/lib/custody/funding";

describe("custody funding", () => {
  const allocations = [
    { custody_id: "c1", wallet_id: "w1", amount_remaining: 500 },
    { custody_id: "c2", wallet_id: "w1", amount_remaining: 200 },
  ];

  const options = [
    { custodyId: "c1", personName: "أحمد", remainingOnWallet: 500 },
    { custodyId: "c2", personName: "سارة", remainingOnWallet: 200 },
  ];

  it("splits personal vs custody for a 1000 subscription", () => {
    const funding = [{ custodyId: "c1", amount: 500 }];
    expect(sumCustodyFunding(funding)).toBe(500);
    expect(personalShareFromFunding(1000, 500)).toBe(500);
    expect(
      validateCustodyFunding({
        expenseAmount: 1000,
        funding,
        walletId: "w1",
        allocations,
        options,
      }),
    ).toBeNull();
  });

  it("rejects funding above custody remaining", () => {
    expect(
      validateCustodyFunding({
        expenseAmount: 1000,
        funding: [{ custodyId: "c1", amount: 600 }],
        walletId: "w1",
        allocations,
        options,
      }),
    ).toMatch(/^custody\.errFundingExceedsPersonRemaining\|/);
  });

  it("rejects custody total above expense", () => {
    expect(
      validateCustodyFunding({
        expenseAmount: 500,
        funding: [
          { custodyId: "c1", amount: 400 },
          { custodyId: "c2", amount: 200 },
        ],
        walletId: "w1",
        allocations,
        options,
      }),
    ).toBe("custody.errFundingExceedsExpense");
  });
});
