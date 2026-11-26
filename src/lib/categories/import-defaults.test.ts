import { describe, expect, it } from "vitest";
import { countMissingDefaultCategories } from "@/lib/categories/import-defaults";
import type { Category, DefaultCategory } from "@/lib/types/database";

function makeCategory(overrides: Partial<Category>): Category {
  return {
    id: "cat-1",
    user_id: "user-1",
    name: "طعام",
    icon: "🍔",
    color: "#22c55e",
    parent_category_id: null,
    flow: "expense",
    sort_order: 1,
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

function makeDefault(overrides: Partial<DefaultCategory>): DefaultCategory {
  return {
    id: "def-1",
    name: "طعام",
    icon: "🍔",
    color: "#22c55e",
    parent_name: null,
    flow: "expense",
    sort_order: 1,
    is_active: true,
    created_at: "2026-01-01T00:00:00.000Z",
    ...overrides,
  };
}

describe("countMissingDefaultCategories", () => {
  it("counts catalog roots and children the user does not own yet", () => {
    const catalog = [
      makeDefault({ id: "d-food", name: "طعام" }),
      makeDefault({ id: "d-tea", name: "شاي", parent_name: "طعام" }),
      makeDefault({ id: "d-rent", name: "إيجار" }),
      makeDefault({ id: "d-old", name: "قديم", is_active: false }),
    ];
    const categories = [
      makeCategory({ id: "food", name: "طعام" }),
      makeCategory({ id: "tea", name: "شاي", parent_category_id: "food" }),
    ];

    expect(countMissingDefaultCategories(catalog, categories)).toBe(1);
  });

  it("counts a child as suggested when the parent root is also missing", () => {
    expect(
      countMissingDefaultCategories(
        [
          makeDefault({ id: "d-food", name: "طعام" }),
          makeDefault({ id: "d-tea", name: "شاي", parent_name: "طعام" }),
        ],
        [],
      ),
    ).toBe(2);
  });

  it("returns zero when the user already has the full active catalog", () => {
    expect(
      countMissingDefaultCategories(
        [
          makeDefault({ id: "d-food", name: "طعام" }),
          makeDefault({ id: "d-tea", name: "شاي", parent_name: "طعام" }),
        ],
        [
          makeCategory({ id: "food", name: "طعام" }),
          makeCategory({ id: "tea", name: "شاي", parent_category_id: "food" }),
        ],
      ),
    ).toBe(0);
  });
});
