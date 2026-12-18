import { describe, expect, it } from "vitest";
import { getExpenseEditBlockReason } from "@/lib/expenses/edit-guards";

describe("getExpenseEditBlockReason", () => {
  it("blocks custody and transfer edits", () => {
    expect(getExpenseEditBlockReason({ type: "custody", offlinePending: false })).toBe(
      "expenses.errEditCustodyBlocked",
    );
    expect(getExpenseEditBlockReason({ type: "transfer", offlinePending: false })).toBe(
      "expenses.errEditTransferBlocked",
    );
  });

  it("blocks unsynced local drafts", () => {
    expect(getExpenseEditBlockReason({ type: "expense", offlinePending: true })).toBe(
      "expenses.errEditOfflinePending",
    );
  });

  it("allows normal expense edits", () => {
    expect(getExpenseEditBlockReason({ type: "expense", offlinePending: false })).toBeNull();
  });
});
