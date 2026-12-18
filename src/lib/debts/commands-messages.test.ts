import { describe, expect, it } from "vitest";
import { isDebtMessageKey } from "@/lib/debts/commands";

describe("isDebtMessageKey", () => {
  it("accepts debts.* keys", () => {
    expect(isDebtMessageKey("debts.errNameRequired")).toBe(true);
    expect(isDebtMessageKey("debts.errPaymentFailed")).toBe(true);
  });

  it("rejects unrelated messages", () => {
    expect(isDebtMessageKey("network failed")).toBe(false);
    expect(isDebtMessageKey("friends.inviteNotFound")).toBe(false);
  });
});
