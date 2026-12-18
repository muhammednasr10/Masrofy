import { describe, expect, it } from "vitest";
import {
  buildWalletPayload,
  emptyWalletForm,
  getInvestmentFormBalance,
  walletToForm,
} from "@/lib/wallets/form";
import type { Investment, Transaction, Wallet } from "@/lib/types/database";

describe("wallets/form", () => {
  it("builds an empty root wallet form", () => {
    expect(emptyWalletForm()).toMatchObject({
      name: "",
      walletType: "bank",
      currentBalance: "0",
      parentWalletId: null,
      investmentId: null,
      cardKind: null,
    });
  });

  it("defaults sub-wallet forms to card debit", () => {
    expect(emptyWalletForm("parent-1")).toMatchObject({
      walletType: "card",
      parentWalletId: "parent-1",
      cardKind: "debit",
    });
  });

  it("maps a wallet into form state with computed balance", () => {
    const wallet = {
      id: "w1",
      name: "Cash",
      wallet_type: "cash",
      icon: "💵",
      color: "#22c55e",
      opening_balance: 100,
      parent_wallet_id: null,
      investment_id: null,
      card_kind: null,
      credit_limit: null,
    } as Wallet;

    const transactions = [
      {
        id: "t1",
        wallet_id: "w1",
        amount: 40,
        type: "expense",
        transfer_role: null,
      },
    ] as Transaction[];

    expect(walletToForm(wallet, transactions)).toMatchObject({
      name: "Cash",
      walletType: "cash",
      currentBalance: "60",
    });
  });

  it("builds payloads for investment and credit sub-wallets", () => {
    expect(
      buildWalletPayload({
        ...emptyWalletForm(),
        name: " ETF ",
        walletType: "investment",
        investmentId: "inv-1",
        currentBalance: "999",
      }),
    ).toMatchObject({
      name: "ETF",
      wallet_type: "investment",
      opening_balance: 0,
      investment_id: "inv-1",
      card_kind: null,
      credit_limit: null,
    });

    expect(
      buildWalletPayload({
        ...emptyWalletForm("bank-1"),
        name: "Visa",
        cardKind: "credit",
        creditLimit: "5000",
      }),
    ).toMatchObject({
      wallet_type: "card",
      parent_wallet_id: "bank-1",
      card_kind: "credit",
      credit_limit: 5000,
      investment_id: null,
    });
  });

  it("reads investment form balance from linked investment", () => {
    const investments = [
      { id: "inv-1", current_value: 1250 } as Investment,
      { id: "inv-2", current_value: 10 } as Investment,
    ];

    expect(getInvestmentFormBalance({ investmentId: "inv-1" }, investments)).toBe(1250);
    // Unlinked investment wallets fall back to the portfolio total.
    expect(getInvestmentFormBalance({ investmentId: null }, investments)).toBe(1260);
  });
});
