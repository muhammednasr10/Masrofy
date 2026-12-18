import { describe, expect, it } from "vitest";
import {
  canRepayCredit,
  getCreditFundingWallets,
  getCreditWallets,
  prefillCreditRepayForm,
  validateCreditRepayForm,
} from "@/lib/wallets/credit-repay";
import { makeWallet } from "@/test/factories";

describe("credit repay helpers", () => {
  const cash = makeWallet({
    id: "cash",
    name: "كاش",
    wallet_type: "cash",
    card_kind: null,
  });
  const debit = makeWallet({
    id: "debit",
    name: "ديبت",
    wallet_type: "card",
    card_kind: "debit",
  });
  const credit = makeWallet({
    id: "credit",
    name: "كريديت",
    wallet_type: "card",
    card_kind: "credit",
    credit_limit: 10000,
    opening_balance: 2000,
  });

  it("splits funding wallets from credit wallets", () => {
    const wallets = [cash, debit, credit];
    expect(getCreditWallets(wallets).map((row) => row.id)).toEqual(["credit"]);
    expect(getCreditFundingWallets(wallets).map((row) => row.id)).toEqual(["cash", "debit"]);
    expect(canRepayCredit(wallets)).toBe(true);
  });

  it("prefills repay form with debit source and credit destination", () => {
    const form = prefillCreditRepayForm([cash, debit, credit], "debit", "credit");
    expect(form.fromWalletId).toBe("debit");
    expect(form.toWalletId).toBe("credit");
    expect(form.note).toBe("سداد كريديت");
  });

  it("rejects repay when destination is not credit", () => {
    expect(
      validateCreditRepayForm(
        {
          fromWalletId: "cash",
          toWalletId: "debit",
          amount: "100",
          note: "سداد كريديت",
          transactionDate: "2026-12-06",
        },
        [cash, debit, credit],
      ),
    ).toBe("wallets.errCreditRepayToCredit");
  });

  it("rejects repay above current credit owed", () => {
    expect(
      validateCreditRepayForm(
        {
          fromWalletId: "cash",
          toWalletId: "credit",
          amount: "2500",
          note: "سداد كريديت",
          transactionDate: "2026-12-06",
        },
        [cash, debit, credit],
        [],
      ),
    ).toMatch(/^wallets\.errCreditRepayExceedsOwed\|/);
  });
});
