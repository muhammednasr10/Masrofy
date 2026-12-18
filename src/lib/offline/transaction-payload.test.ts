import { describe, expect, it } from "vitest";
import { toInsertTransactionPayload } from "@/lib/offline/transaction-payload";

describe("toInsertTransactionPayload", () => {
  it("strips update-only fields down to insert shape", () => {
    expect(
      toInsertTransactionPayload({
        transactionId: "tx-1",
        wallet_id: "w1",
        category_id: "c1",
        amount: 40,
        type: "expense",
        note: "tea",
        transaction_date: "2026-02-01",
      }),
    ).toEqual({
      wallet_id: "w1",
      category_id: "c1",
      amount: 40,
      type: "expense",
      note: "tea",
      transaction_date: "2026-02-01",
    });
  });
});
