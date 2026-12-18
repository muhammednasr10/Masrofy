import { describe, expect, it } from "vitest";
import { resolveLoadedMonthDraftState } from "@/lib/plan/month-drafts-load";
import type {
  AnnualPlanTemplate,
  Category,
  MonthlyPlan,
  PlanItem,
} from "@/lib/types/database";

function category(partial: Partial<Category> & Pick<Category, "id" | "name">): Category {
  return {
    user_id: "u1",
    parent_category_id: null,
    icon: "📦",
    color: "#000",
    sort_order: 0,
    flow: "expense",
    special_key: null,
    created_at: "",
    ...partial,
  };
}

describe("resolveLoadedMonthDraftState", () => {
  const categories = [category({ id: "food", name: "Food" })];

  it("uses empty drafts when plan failed to load", () => {
    const result = resolveLoadedMonthDraftState({
      categories,
      plan: null,
      planItems: [],
      planError: "boom",
      annualTemplate: null,
      annualTemplateItems: [],
      horizonUsesHorizon: false,
      horizonPlannedIncome: 0,
      horizonPlannedByCategory: new Map(),
    });

    expect(result.plan).toBeNull();
    expect(result.planItems).toEqual([]);
    expect(result.planError).toBe("boom");
    expect(result.draft.income).toBe("");
  });

  it("seeds from annual template when no month plan exists", () => {
    const annualTemplate = {
      planned_income: 5000,
      notes: "annual",
    } as AnnualPlanTemplate;

    const result = resolveLoadedMonthDraftState({
      categories,
      plan: null,
      planItems: [],
      planError: null,
      annualTemplate,
      annualTemplateItems: [],
      horizonUsesHorizon: false,
      horizonPlannedIncome: 0,
      horizonPlannedByCategory: new Map(),
    });

    expect(result.draft.income).toBe("5000");
    expect(result.draft.notes).toBe("annual");
  });

  it("keeps saved plan income when plan items failed", () => {
    const plan = {
      planned_income: 1200,
      notes: "saved",
    } as MonthlyPlan;

    const result = resolveLoadedMonthDraftState({
      categories,
      plan,
      planItems: [{ category_id: "food", planned_amount: 10 } as PlanItem],
      planError: "items failed",
      annualTemplate: null,
      annualTemplateItems: [],
      horizonUsesHorizon: false,
      horizonPlannedIncome: 0,
      horizonPlannedByCategory: new Map(),
    });

    expect(result.planItems).toEqual([]);
    expect(result.draft.income).toBe("1200");
    expect(result.draft.notes).toBe("saved");
  });
});
