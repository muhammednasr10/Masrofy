import { describe, expect, it } from "vitest";
import { findBestCategoryInText, matchCategoryId } from "@/lib/expenses/voice-parse-match";

const hints = [
  { id: "1", name: "طعام", flow: "expense" as const },
  { id: "2", name: "مواصلات", flow: "expense" as const },
];

describe("findBestCategoryInText", () => {
  it("understands أكل as طعام inside a spoken sentence", () => {
    expect(findBestCategoryInText("اشتريت أكل النهارده", hints)).toEqual({
      id: "1",
      name: "طعام",
    });
  });

  it("keeps the first mentioned category when a later one is also in the chunk", () => {
    expect(findBestCategoryInText("طعام وكمان مواصلات", hints)).toEqual({
      id: "1",
      name: "طعام",
    });
  });

  it("prefers a specific catalog category when the user already has it", () => {
    expect(
      findBestCategoryInText("اشتريت فطار", [
        ...hints,
        { id: "5", name: "فطار", flow: "expense" as const },
      ]),
    ).toEqual({ id: "5", name: "فطار" });
  });
});

describe("matchCategoryId", () => {
  it("maps LLM labels such as أكل onto the registered طعام category", () => {
    expect(matchCategoryId("أكل", hints)).toBe("1");
    expect(matchCategoryId("طعام", hints)).toBe("1");
  });
});
