import { describe, expect, it } from "vitest";
import {
  REPORTS_ADVANCED_SECTION_IDS,
  REPORTS_PRIMARY_SECTION_IDS,
  shouldShowReportsAdvanced,
} from "@/lib/reports/advanced-disclosure";

describe("reports advanced disclosure", () => {
  it("keeps primary and advanced section ids distinct", () => {
    const primary = new Set(REPORTS_PRIMARY_SECTION_IDS);
    for (const id of REPORTS_ADVANCED_SECTION_IDS) {
      expect(primary.has(id as never)).toBe(false);
    }
  });

  it("only shows advanced sections when expanded", () => {
    expect(shouldShowReportsAdvanced(false)).toBe(false);
    expect(shouldShowReportsAdvanced(true)).toBe(true);
  });
});
