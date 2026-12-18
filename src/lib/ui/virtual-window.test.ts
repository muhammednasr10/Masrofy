import { describe, expect, it } from "vitest";
import { getVirtualWindow } from "@/lib/ui/virtual-window";

describe("getVirtualWindow", () => {
  it("returns an empty window for zero items", () => {
    expect(
      getVirtualWindow({
        scrollTop: 0,
        viewportHeight: 400,
        itemCount: 0,
        itemHeight: 48,
      }),
    ).toEqual({ start: 0, end: 0, offsetTop: 0, totalHeight: 0 });
  });

  it("windows a long list around the scroll position", () => {
    const window = getVirtualWindow({
      scrollTop: 480,
      viewportHeight: 240,
      itemCount: 200,
      itemHeight: 48,
      overscan: 2,
    });

    expect(window.totalHeight).toBe(9600);
    expect(window.start).toBe(8); // floor(480/48)-2
    expect(window.end).toBe(8 + 5 + 4); // visible ceil(240/48)=5 + overscan*2
    expect(window.offsetTop).toBe(8 * 48);
  });
});
