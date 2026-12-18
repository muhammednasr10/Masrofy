import { describe, expect, it } from "vitest";
import { categoryMatchesTableFilters } from "@/lib/categories/table-filters";
import type { Category } from "@/lib/types/database";

function makeCategory(overrides: Partial<Category> & Pick<Category, "id" | "name">): Category {
  return {
    user_id: "u1",
    icon: "📁",
    color: "#000",
    parent_category_id: null,
    flow: "expense",
    sort_order: 1,
    created_at: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

describe("categoryMatchesTableFilters", () => {
  const root = makeCategory({ id: "root", name: "Food" });
  const child = makeCategory({
    id: "child",
    name: "Groceries",
    parent_category_id: "root",
  });
  const categories = [root, child];

  it("matches all rows when filters are empty", () => {
    expect(
      categoryMatchesTableFilters(root, categories, {
        nameQuery: "",
        flowFilter: "",
        kindFilter: "",
        subsFilter: "",
      }),
    ).toBe(true);
    expect(
      categoryMatchesTableFilters(child, categories, {
        nameQuery: "",
        flowFilter: "",
        kindFilter: "",
        subsFilter: "",
      }),
    ).toBe(true);
  });

  it("filters by name query case-insensitively", () => {
    const filters = {
      nameQuery: "groc",
      flowFilter: "" as const,
      kindFilter: "" as const,
      subsFilter: "" as const,
    };

    expect(categoryMatchesTableFilters(root, categories, filters)).toBe(false);
    expect(categoryMatchesTableFilters(child, categories, filters)).toBe(true);
  });

  it("filters root categories with children for subsFilter", () => {
    const withSubs = {
      nameQuery: "",
      flowFilter: "" as const,
      kindFilter: "" as const,
      subsFilter: "with" as const,
    };
    const withoutSubs = {
      nameQuery: "",
      flowFilter: "" as const,
      kindFilter: "" as const,
      subsFilter: "without" as const,
    };

    expect(categoryMatchesTableFilters(root, categories, withSubs)).toBe(true);
    expect(categoryMatchesTableFilters(child, categories, withSubs)).toBe(false);
    expect(categoryMatchesTableFilters(root, categories, withoutSubs)).toBe(false);
    expect(categoryMatchesTableFilters(child, categories, withoutSubs)).toBe(true);
  });

  it("filters by flow and kind", () => {
    const incomeRoot = makeCategory({ id: "income", name: "Salary", flow: "income" });

    expect(
      categoryMatchesTableFilters(incomeRoot, [incomeRoot], {
        nameQuery: "",
        flowFilter: "income",
        kindFilter: "root",
        subsFilter: "",
      }),
    ).toBe(true);

    expect(
      categoryMatchesTableFilters(child, categories, {
        nameQuery: "",
        flowFilter: "expense",
        kindFilter: "sub",
        subsFilter: "",
      }),
    ).toBe(true);

    expect(
      categoryMatchesTableFilters(child, categories, {
        nameQuery: "",
        flowFilter: "income",
        kindFilter: "",
        subsFilter: "",
      }),
    ).toBe(false);
  });
});