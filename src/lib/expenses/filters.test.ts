import { describe, expect, it } from "vitest";
import { filterTransactions } from "@/lib/expenses/filters";
import { makeTransaction } from "@/test/factories";

describe("filterTransactions wallet + transfers", () => {
  it("keeps both transfer legs when either wallet matches", () => {
    const rows = filterTransactions(
      [
        makeTransaction({
          id: "out",
          type: "transfer",
          transfer_role: "out",
          wallet_id: "cash",
          internal_transfer_id: "tr-1",
          amount: 200,
        }),
        makeTransaction({
          id: "in",
          type: "transfer",
          transfer_role: "in",
          wallet_id: "bank",
          internal_transfer_id: "tr-1",
          amount: 200,
        }),
        makeTransaction({
          id: "expense",
          type: "expense",
          wallet_id: "bank",
          amount: 50,
        }),
      ],
      {
        search: "",
        dateFrom: "",
        dateTo: "",
        categoryId: "",
        walletId: "cash",
        type: "all",
      },
    );

    expect(rows.map((row) => row.id).sort()).toEqual(["in", "out"]);
  });
});
