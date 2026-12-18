import { describe, expect, it } from "vitest";
import {
  buildHabitSuggestions,
  buildHabitSuggestionsFromMonthTransactions,
} from "@/lib/expenses/habit-suggestions";

describe("buildHabitSuggestions", () => {
  const categories = [
    { id: "food", name: "طعام", icon: "🍔" },
    { id: "transport", name: "مواصلات", icon: "🚗" },
  ];

  it("surfaces repeating expense habits", () => {
    const suggestions = buildHabitSuggestions(
      [
        { id: "1", type: "expense", amount: 50, category_id: "transport", note: "أوبر" },
        { id: "2", type: "expense", amount: 50, category_id: "transport", note: "أوبر" },
        { id: "3", type: "expense", amount: 120, category_id: "food", note: "أكل" },
        { id: "4", type: "expense", amount: 120, category_id: "food", note: null },
        { id: "5", type: "expense", amount: 120, category_id: "food", note: null },
        { id: "6", type: "income", amount: 5000, category_id: "food", note: null },
      ],
      categories,
      2,
    );

    expect(suggestions).toHaveLength(2);
    expect(suggestions[0]).toMatchObject({
      categoryId: "food",
      amount: 120,
      count: 3,
    });
    expect(suggestions[1]).toMatchObject({
      categoryId: "transport",
      amount: 50,
      count: 2,
    });
  });

  it("ignores one-off expenses", () => {
    expect(
      buildHabitSuggestions(
        [{ id: "1", type: "expense", amount: 80, category_id: "food", note: null }],
        categories,
      ),
    ).toEqual([]);
  });

  it("derives categories from nested month transaction rows", () => {
    const suggestions = buildHabitSuggestionsFromMonthTransactions(
      [
        {
          id: "1",
          type: "expense",
          amount: 40,
          category_id: "food",
          note: null,
          categories: { name: "طعام", icon: "🍔" },
        },
        {
          id: "2",
          type: "expense",
          amount: 40,
          category_id: "food",
          note: null,
          categories: { name: "طعام", icon: "🍔" },
        },
      ],
      1,
    );

    expect(suggestions).toEqual([
      expect.objectContaining({
        categoryId: "food",
        categoryName: "طعام",
        amount: 40,
        count: 2,
      }),
    ]);
  });
});
