import { describe, expect, it } from "vitest";
import { syntheticBalanceRowsFromNets } from "@/lib/transactions/wallet-nets";
import { getWalletTransactionNet } from "@/lib/wallets/balance";

describe("syntheticBalanceRowsFromNets", () => {
  it("encodes positive and negative nets so balance helpers match", () => {
    const rows = syntheticBalanceRowsFromNets(
      [
        { wallet_id: "cash", net: 250 },
        { wallet_id: "bank", net: -40 },
        { wallet_id: "empty", net: 0 },
      ],
      "2026-03-15",
    );

    expect(rows).toHaveLength(2);
    expect(getWalletTransactionNet("cash", rows as never, "2026-03-15")).toBe(250);
    expect(getWalletTransactionNet("bank", rows as never, "2026-03-15")).toBe(-40);
    expect(getWalletTransactionNet("empty", rows as never, "2026-03-15")).toBe(0);
  });
});
