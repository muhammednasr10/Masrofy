import { describe, expect, it } from "vitest";
import { shouldShowCustodyProtections } from "@/lib/custody/section-disclosure";

describe("shouldShowCustodyProtections", () => {
  it("stays collapsed by default", () => {
    expect(shouldShowCustodyProtections(false)).toBe(false);
  });

  it("opens when the user expands or when forced", () => {
    expect(shouldShowCustodyProtections(true)).toBe(true);
    expect(shouldShowCustodyProtections(false, true)).toBe(true);
  });
});
