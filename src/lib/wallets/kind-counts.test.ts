import { describe, expect, it } from "vitest";
import { countWalletKinds } from "@/lib/wallets/kind-counts";
import { makeWallet } from "@/test/factories";

describe("countWalletKinds", () => {
  it("counts top-level wallets by kind and ignores investment wallets", () => {
    const counts = countWalletKinds([
      makeWallet({ id: "1", wallet_type: "cash" }),
      makeWallet({ id: "2", wallet_type: "bank" }),
      makeWallet({ id: "3", wallet_type: "wallet" }),
      makeWallet({ id: "4", wallet_type: "card", card_kind: "debit" }),
      makeWallet({ id: "5", wallet_type: "card", card_kind: "credit" }),
      makeWallet({ id: "6", wallet_type: "investment" }),
    ]);

    expect(counts).toEqual({
      total: 5,
      cash: 1,
      bank: 1,
      wallet: 1,
      debit: 1,
      credit: 1,
    });
  });

  it("does not count debit/credit cards that are branches under a bank", () => {
    const counts = countWalletKinds([
      makeWallet({ id: "cash-1", wallet_type: "cash" }),
      makeWallet({ id: "cash-2", wallet_type: "cash" }),
      makeWallet({ id: "cash-3", wallet_type: "cash" }),
      makeWallet({ id: "cib", name: "بنك CIB", wallet_type: "bank" }),
      makeWallet({ id: "misr", name: "بنك مصر", wallet_type: "bank" }),
      makeWallet({
        id: "swype",
        wallet_type: "card",
        card_kind: "credit",
        parent_wallet_id: "cib",
      }),
      makeWallet({
        id: "credit",
        wallet_type: "card",
        card_kind: "credit",
        parent_wallet_id: "cib",
      }),
      makeWallet({
        id: "debit",
        wallet_type: "card",
        card_kind: "debit",
        parent_wallet_id: "cib",
      }),
    ]);

    expect(counts).toEqual({
      total: 5,
      cash: 3,
      bank: 2,
      wallet: 0,
      debit: 0,
      credit: 0,
    });
  });
});
