import { describe, expect, it } from "vitest";
import { buildBudgetNotificationCopy, isBudgetAlert } from "@/lib/notifications/budget-push";

describe("budget push helpers", () => {
  it("detects budget alerts", () => {
    expect(isBudgetAlert({ id: "plan-over-budget" } as never)).toBe(true);
    expect(isBudgetAlert({ id: "category-budget-food" } as never)).toBe(true);
    expect(isBudgetAlert({ id: "wallet-reconciliation" } as never)).toBe(false);
  });

  it("builds notification copy with plan href", () => {
    const copy = buildBudgetNotificationCopy(
      {
        id: "plan-over-budget",
        tone: "red",
        icon: "📋",
        title: "تجاوزت خطة المصروفات",
        description: "صرفت أكثر",
        actionLabel: "راجع",
        href: "/plan",
      },
      "ar",
    );

    expect(copy.url).toBe("/plan");
    expect(copy.title).toContain("المصروفات");
  });
});
