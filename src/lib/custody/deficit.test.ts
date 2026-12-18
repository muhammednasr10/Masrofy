import { describe, expect, it } from "vitest";
import {
  inventoryBelowCustodyClaim,
  listWalletCustodyDeficits,
  sumCustodyDeficit,
} from "@/lib/custody/deficit";
import { makeTransaction, makeWallet } from "@/test/factories";

describe("custody deficit helpers", () => {
  it("lists wallets with negative personal available", () => {
    const cash = makeWallet({ id: "w1", name: "نقدي", opening_balance: 1000 });
    const bank = makeWallet({ id: "w2", name: "بنك", opening_balance: 5000 });
    const deficits = listWalletCustodyDeficits({
      wallets: [cash, bank],
      transactions: [makeTransaction({ id: "t1", wallet_id: "w1", amount: 0, type: "expense" })],
      allocations: [
        { custody_id: "c1", wallet_id: "w1", amount_remaining: 1500 },
        { custody_id: "c2", wallet_id: "w2", amount_remaining: 100 },
      ],
    });

    expect(deficits).toHaveLength(1);
    expect(deficits[0]?.walletId).toBe("w1");
    expect(deficits[0]?.deficit).toBe(500);
    expect(sumCustodyDeficit(deficits)).toBe(500);
  });

  it("flags inventory when actual cash is below custody claim", () => {
    expect(inventoryBelowCustodyClaim({ actualBalance: 200, custodyOnWallet: 500 })).toEqual({
      custody: 500,
      actual: 200,
      shortfall: 300,
    });
    expect(inventoryBelowCustodyClaim({ actualBalance: 500, custodyOnWallet: 500 })).toBeNull();
  });
});
