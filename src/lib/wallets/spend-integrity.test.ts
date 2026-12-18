import { describe, expect, it } from "vitest";
import {
  classifySpendIntegrityError,
  spendIntegrityErrorKey,
} from "@/lib/wallets/spend-integrity";

describe("spend integrity helpers", () => {
  it("classifies server exception messages", () => {
    expect(classifySpendIntegrityError("cash_overdraft_hard_block")).toBe(
      "cash_overdraft_hard_block",
    );
    expect(classifySpendIntegrityError("ERROR: personal_available_hard_block")).toBe(
      "personal_available_hard_block",
    );
    expect(classifySpendIntegrityError("random")).toBeNull();
  });

  it("maps violations to expense keys", () => {
    expect(spendIntegrityErrorKey("cash_overdraft_hard_block")).toBe(
      "expenses.errCashHardBlock",
    );
    expect(spendIntegrityErrorKey("personal_available_hard_block")).toBe(
      "expenses.errPersonalHardBlockServer",
    );
  });
});
