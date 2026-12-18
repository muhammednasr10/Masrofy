import { describe, expect, it } from "vitest";
import { shouldExpandReportDetails } from "@/lib/reports/mobile-summary";

describe("shouldExpandReportDetails", () => {
  it("always expands on desktop-width viewports", () => {
    expect(shouldExpandReportDetails(false, false)).toBe(true);
  });

  it("requires an explicit expand on compact viewports", () => {
    expect(shouldExpandReportDetails(true, false)).toBe(false);
    expect(shouldExpandReportDetails(true, true)).toBe(true);
  });
});
