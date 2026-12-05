import { describe, expect, it } from "vitest";
import { inflateRect, placeTourTooltip } from "@/lib/guide/tour-layout";

describe("tour layout", () => {
  it("inflates highlight padding", () => {
    const inflated = inflateRect(
      { top: 40, left: 40, width: 100, height: 40, bottom: 80, right: 140 },
      8,
    );
    expect(inflated.top).toBe(32);
    expect(inflated.left).toBe(32);
    expect(inflated.width).toBe(116);
    expect(inflated.height).toBe(56);
  });

  it("keeps the tooltip inside a narrow mobile viewport", () => {
    const placement = placeTourTooltip(
      { top: 500, left: 10, width: 80, height: 40, bottom: 540, right: 90 },
      { width: 360, height: 640 },
      320,
    );

    expect(placement.left).toBeGreaterThanOrEqual(12);
    expect(placement.left + placement.maxWidth).toBeLessThanOrEqual(360 - 12);
    expect(placement.top).toBeGreaterThanOrEqual(12);
  });
});
