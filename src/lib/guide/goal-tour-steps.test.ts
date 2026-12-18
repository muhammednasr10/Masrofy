import { describe, expect, it } from "vitest";
import { GUIDE_GOAL_TOURS, getGuideGoalTourSteps } from "@/lib/guide/goal-tour-steps";

describe("guide goal tours", () => {
  it("builds short first-week and custody paths", () => {
    expect(getGuideGoalTourSteps("firstWeek").length).toBeGreaterThan(3);
    expect(getGuideGoalTourSteps("custody").some((step) => step.id === "wallets-custody")).toBe(
      true,
    );
    expect(GUIDE_GOAL_TOURS.plan.steps.some((step) => step.id === "plan-advanced")).toBe(true);
  });
});
