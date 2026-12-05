import { describe, expect, it } from "vitest";
import { summarizeTransactionsByWallet } from "@/lib/reports/summaries";
import { makeTransaction, makeWallet } from "@/test/factories";

describe("summarizeTransactionsByWallet", () => {
  it("skips transfer and custody rows so they do not inflate income or expenses", () => {
    const wallet = makeWallet({ id: "wallet-1", name: "بنك" });
    const rows = summarizeTransactionsByWallet(
      [
        makeTransaction({
          id: "tx-1",
          wallet_id: wallet.id,
          type: "expense",
          amount: 100,
        }),
        makeTransaction({
          id: "tx-2",
          wallet_id: wallet.id,
          type: "income",
          amount: 500,
        }),
        makeTransaction({
          id: "tx-3",
          wallet_id: wallet.id,
          type: "transfer",
          transfer_role: "out",
          amount: 250,
          category_id: null,
        }),
        makeTransaction({
          id: "tx-4",
          wallet_id: wallet.id,
          type: "custody",
          transfer_role: "in",
          amount: 900,
          category_id: null,
        }),
      ],
      [wallet],
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      walletId: wallet.id,
      expenses: 100,
      income: 500,
      net: 400,
      transactionCount: 2,
    });
  });
});
