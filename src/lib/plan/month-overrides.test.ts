import { describe, expect, it } from "vitest";
import type { HorizonLineDraft } from "@/lib/plan/horizon";
import {
  buildMonthPlanOverrides,
  resolveEffectiveMonthPlan,
} from "@/lib/plan/month-overrides";
import type { Category, MonthlyPlan, PlanItem } from "@/lib/types/database";

function line(patch: Partial<HorizonLineDraft> = {}): HorizonLineDraft {
  return {
    amount: "5000",
    cadence: "monthly",
    certainty: "confirmed",
    startDate: "2026-01-01",
    endDate: "2026-12-31",
    ...patch,
  };
}

function category(id: string, flow: "income" | "expense", parent: string | null = null): Category {
  return {
    id,
    user_id: "u",
    name: id,
    icon: "•",
    color: "#000",
    parent_category_id: parent,
    flow,
    sort_order: 1,
    created_at: "",
  };
}

function monthlyPlan(income: number): MonthlyPlan {
  return {
    id: "mp1",
    user_id: "u",
    plan_month: "2026-11-01",
    planned_income: income,
    notes: null,
    created_at: "",
    updated_at: "",
  };
}

function planItem(categoryId: string, amount: number): PlanItem {
  return {
    id: `pi-${categoryId}`,
    user_id: "u",
    plan_id: "mp1",
    category_id: categoryId,
    planned_amount: amount,
    sort_order: 1,
    created_at: "",
  };
}

describe("month plan overrides", () => {
  const food = category("food", "expense");
  const dues = category("dues", "expense");
  const salary = category("salary", "income");
  const categories = [food, dues, salary];
  const lines = {
    food: line({ amount: "3000" }),
    dues: line({
      amount: "4000",
      startDate: "2026-12-01",
      endDate: "2026-12-30",
    }),
    salary: line({ amount: "19000" }),
  };

  it("overlays saved monthly amounts on top of horizon", () => {
    const resolved = resolveEffectiveMonthPlan(
      categories,
      lines,
      "2026-11-01",
      "2026-11-30",
      monthlyPlan(20000),
      [planItem("food", 4000)],
    );

    expect(resolved.source).toBe("month");
    expect(resolved.plan?.planned_income).toBe(20000);
    expect(resolved.planItems.find((item) => item.category_id === "food")?.planned_amount).toBe(
      4000,
    );
  });

  it("keeps horizon amounts for categories missing from the monthly plan", () => {
    const resolved = resolveEffectiveMonthPlan(
      categories,
      lines,
      "2026-12-01",
      "2026-12-31",
      monthlyPlan(19000),
      [planItem("food", 3000)],
    );

    expect(resolved.planItems.find((item) => item.category_id === "dues")?.planned_amount).toBe(
      4000,
    );
    expect(resolved.planItems.find((item) => item.category_id === "food")?.planned_amount).toBe(
      3000,
    );
  });

  it("falls back to horizon when no monthly plan exists", () => {
    const resolved = resolveEffectiveMonthPlan(
      categories,
      lines,
      "2026-11-01",
      "2026-11-30",
      null,
      [],
    );

    expect(resolved.source).toBe("horizon");
    expect(resolved.plan?.planned_income).toBe(19000);
    expect(resolved.planItems.find((item) => item.category_id === "food")?.planned_amount).toBe(
      3000,
    );
  });

  it("reports only categories that truly differ after merge", () => {
    const overrides = buildMonthPlanOverrides(
      categories,
      lines,
      "2026-12-01",
      "2026-12-31",
      monthlyPlan(20000),
      [planItem("food", 4500)],
    );

    expect(overrides.hasMonthPlan).toBe(true);
    expect(overrides.hasDifferences).toBe(true);
    expect(overrides.income).toEqual({ baseline: 19000, amount: 20000 });
    expect(overrides.byCategory.food).toEqual({ baseline: 3000, amount: 4500 });
    expect(overrides.byCategory.dues).toBeUndefined();
  });
});
