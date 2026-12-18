import { describe, expect, it } from "vitest";
import { makeInvestment, makeWallet } from "@/test/factories";
import {
  buildInventoryDisplayRows,
  getActualBalanceLabelKey,
  getInventoryNetAdjustment,
  getReconcilableWallets,
  getRecordedBalanceLabelKey,
  summarizePortfolioWealth,
} from "@/lib/wallets/reconciliation";

describe("reconcilable wallet display", () => {
  const bank = makeWallet({
    id: "bank",
    name: "البنك",
    wallet_type: "bank",
    parent_wallet_id: null,
    sort_order: 1,
  });
  const debit = makeWallet({
    id: "debit",
    name: "خصم",
    wallet_type: "card",
    card_kind: "debit",
    parent_wallet_id: "bank",
    sort_order: 1,
  });
  const credit = makeWallet({
    id: "credit",
    name: "ائتمان",
    wallet_type: "card",
    card_kind: "credit",
    parent_wallet_id: "bank",
    sort_order: 2,
  });
  const cash = makeWallet({
    id: "cash",
    name: "كاش",
    wallet_type: "cash",
    parent_wallet_id: null,
    sort_order: 2,
  });
  const investment = makeWallet({
    id: "invest",
    name: "استثمار",
    wallet_type: "investment",
    investment_id: "inv-1",
    parent_wallet_id: null,
    sort_order: 3,
  });
  const wallets = [bank, debit, credit, cash, investment];

  it("shows the parent bank and its sub-wallets in inventory", () => {
    const rows = buildInventoryDisplayRows(wallets);

    expect(rows.map((row) => [row.wallet.id, row.editable])).toEqual([
      ["bank", false],
      ["debit", true],
      ["credit", true],
      ["cash", true],
    ]);
    expect(getReconcilableWallets(wallets).map((wallet) => wallet.id)).toEqual([
      "debit",
      "credit",
      "cash",
    ]);
  });

  it("nets cash gains against credit-owed increases", () => {
    expect(
      getInventoryNetAdjustment([
        { wallet: cash, difference: 100 },
        { wallet: credit, difference: 100 },
      ]),
    ).toBe(0);
  });

  it("creates a positive net for extra cash", () => {
    expect(getInventoryNetAdjustment([{ wallet: cash, difference: 250 }])).toBe(250);
  });

  it("still lists sub-wallets if the parent is missing from the payload", () => {
    const rows = buildInventoryDisplayRows([debit, credit, cash]);

    expect(rows.map((row) => row.wallet.id).sort()).toEqual(["cash", "credit", "debit"]);
    expect(rows.every((row) => row.editable)).toBe(true);
  });

  it("maps inventory balance labels to message keys", () => {
    expect(getRecordedBalanceLabelKey(cash)).toBe("wallets.labelRecordedBalance");
    expect(getActualBalanceLabelKey(cash)).toBe("wallets.labelActualBalance");
    expect(getRecordedBalanceLabelKey(credit)).toBe("wallets.labelRecordedCredit");
    expect(getActualBalanceLabelKey(credit)).toBe("wallets.labelActualCredit");
    expect(getRecordedBalanceLabelKey(investment)).toBe("wallets.labelRecordedInvestment");
    expect(getActualBalanceLabelKey(investment)).toBe("wallets.labelActualInvestment");
  });

  it("ignores investment wallets in portfolio wealth maths", () => {
    const liquidCash = makeWallet({
      ...cash,
      opening_balance: 1000,
    });
    const investWallet = makeWallet({
      ...investment,
      opening_balance: 5000,
    });
    const creditWallet = makeWallet({
      ...credit,
      parent_wallet_id: null,
      opening_balance: 800,
      credit_limit: 5000,
    });

    const summary = summarizePortfolioWealth(
      [liquidCash, investWallet, creditWallet],
      [],
      [makeInvestment({ id: "inv-1", current_value: 5200 })],
    );

    expect(summary.liquidTotal).toBe(1000);
    expect(summary.investmentTotal).toBe(0);
    expect(summary.creditTotal).toBe(800);
    expect(summary.parentOwnBalance).toBe(0);
    expect(summary.assetTotal).toBe(1000);
  });
});
