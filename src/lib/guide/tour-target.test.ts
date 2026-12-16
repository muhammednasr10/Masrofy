import { describe, expect, it } from "vitest";
import { pickVisibleTourTarget } from "@/lib/guide/tour-target";
import { GUIDE_TOUR_STEPS } from "@/lib/guide/tour-steps";

describe("pickVisibleTourTarget", () => {
  it("skips hidden desktop copies and returns the visible mobile target", () => {
    const hidden = { id: "desktop" };
    const visible = { id: "mobile" };

    const picked = pickVisibleTourTarget(
      [hidden, visible],
      (element) => element.id === "mobile",
    );

    expect(picked).toBe(visible);
  });

  it("returns null when every matching target is hidden", () => {
    const picked = pickVisibleTourTarget([{ id: "hidden" }], () => false);
    expect(picked).toBeNull();
  });
});

describe("guide tour nav targets", () => {
  it("highlights the whole primary strip instead of a hidden dashboard link", () => {
    const step = GUIDE_TOUR_STEPS.find((item) => item.id === "nav-primary");
    expect(step?.target).toBe("nav-primary");
  });
});
