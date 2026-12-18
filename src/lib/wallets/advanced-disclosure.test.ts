import { describe, expect, it } from "vitest";
import { shouldShowWalletsAdvanced } from "@/lib/wallets/advanced-disclosure";

describe("wallets advanced disclosure", () => {
  it("stays collapsed until expanded or forced", () => {
    expect(shouldShowWalletsAdvanced(false)).toBe(false);
    expect(shouldShowWalletsAdvanced(true)).toBe(true);
    expect(shouldShowWalletsAdvanced(false, true)).toBe(true);
  });
});
