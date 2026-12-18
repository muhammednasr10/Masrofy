import { describe, expect, it } from "vitest";
import { buildEffectiveCategoryPlans } from "@/lib/plan/effective-category-plans";
import type { Category, PlanItem } from "@/lib/types/database";

function category(partial: Partial<Category> & Pick<Category, "id" | "name">): Category {
  return {
    user_id: "u1",
    parent_id: null,
    icon: "📦",
    color: "#000",
    sort_order: 0,
    flow: "expense",
    special_key: null,
    created_at: "",
    ...partial,
  } as Category;
}

describe("buildEffectiveCategoryPlans", () => {
  it("returns drafts unchanged when horizon is unused", () => {
    const categories = [category({ id: "food", name: "Food" })];
    const drafts = { food: "100" };

    expect(
      buildEffectiveCategoryPlans(
        categories,
        drafts,
        { usesHorizon: false, plannedByCategory: new Map() },
        [],
      ),
    ).toEqual(drafts);
  });

  it("applies horizon amounts and keeps explicit month overrides", () => {
    const categories = [category({ id: "food", name: "Food" })];
    const planItems = [
      {
        id: "pi1",
        plan_id: "p1",
        category_id: "food",
        planned_amount: 80,
      } as PlanItem,
    ];

    const next = buildEffectiveCategoryPlans(
      categories,
      { food: "90" },
      {
        usesHorizon: true,
        plannedByCategory: new Map([["food", 50]]),
      },
      planItems,
    );

    expect(next.food).toBe("90");
  });
});
