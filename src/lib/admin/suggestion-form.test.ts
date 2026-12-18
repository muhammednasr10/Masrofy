import { describe, expect, it } from "vitest";
import {
  buildParentNameOptions,
  formToReviewEdits,
  suggestionToForm,
  validateSuggestionReviewForm,
} from "@/lib/admin/suggestion-form";
import type { CategorySuggestion, DefaultCategory } from "@/lib/types/database";

describe("admin/suggestion-form", () => {
  it("maps a suggestion into form state", () => {
    const suggestion = {
      name: "Taxi",
      icon: "🚕",
      color: "#111",
      parent_name: "Transport",
    } as CategorySuggestion;

    expect(suggestionToForm(suggestion)).toEqual({
      name: "Taxi",
      icon: "🚕",
      color: "#111",
      isSub: true,
      parentName: "Transport",
    });
  });

  it("validates name and parent requirements", () => {
    expect(
      validateSuggestionReviewForm({
        name: " ",
        icon: "x",
        color: "#000",
        isSub: false,
        parentName: null,
      }),
    ).toBe("admin.errSuggestionNameRequired");

    expect(
      validateSuggestionReviewForm({
        name: "Food",
        icon: "x",
        color: "#000",
        isSub: true,
        parentName: " ",
      }),
    ).toBe("admin.errSuggestionParentRequired");
  });

  it("builds review edits and parent options", () => {
    const catalog = [
      { name: "Food", parent_name: null },
      { name: "Groceries", parent_name: "Food" },
    ] as DefaultCategory[];

    expect(buildParentNameOptions(catalog, "Legacy")).toEqual(["Legacy", "Food"]);
    expect(
      formToReviewEdits({
        name: "  Sub  ",
        icon: "🍕",
        color: "#f00",
        isSub: true,
        parentName: "Food",
      }),
    ).toEqual({
      name: "Sub",
      icon: "🍕",
      color: "#f00",
      parentName: "Food",
    });
  });
});
