import { describe, expect, it } from "vitest";
import { buildPlanDueNotificationCopy } from "@/lib/plan/load-due-plan-lines";
import type { DuePlanLine } from "@/lib/plan/expected-day";

const line = {
  answerId: "a1",
  categoryId: "c1",
  name: "Rent",
  amount: 100,
  flow: "expense",
  dueDate: "2026-04-01",
  walletId: null,
} as DuePlanLine;

describe("buildPlanDueNotificationCopy", () => {
  it("builds Arabic copy for a single due line", () => {
    const copy = buildPlanDueNotificationCopy([line], true);
    expect(copy.title).toBe("مصروفي");
    expect(copy.body).toContain("Rent");
  });

  it("builds English copy for multiple due lines", () => {
    const copy = buildPlanDueNotificationCopy([line, { ...line, answerId: "a2" }], false);
    expect(copy.title).toBe("Masrofy");
    expect(copy.body).toContain("2");
  });
});
