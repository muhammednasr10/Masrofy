import { describe, expect, it } from "vitest";
import { buildSurplusSavingsNudge } from "@/lib/dashboard/surplus-savings";

describe("surplus savings nudge", () => {
  it("picks the goal closest to completion when plan has remaining", () => {
    const nudge = buildSurplusSavingsNudge({
      spendLeft: {
        hasPlan: true,
        remaining: 500,
        closest: null,
      },
      goals: [
        {
          id: "far",
          name: "سيارة",
          target_amount: 100000,
          current_amount: 1000,
          is_completed: false,
        } as never,
        {
          id: "near",
          name: "إجازة",
          target_amount: 5000,
          current_amount: 4500,
          is_completed: false,
        } as never,
      ],
    });

    expect(nudge?.goalId).toBe("near");
    expect(nudge?.amount).toBe(500);
  });

  it("returns null without plan surplus or active goals", () => {
    expect(
      buildSurplusSavingsNudge({
        spendLeft: { hasPlan: false },
        goals: [],
      }),
    ).toBeNull();
  });
});
