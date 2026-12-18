import { describe, expect, it } from "vitest";
import { matchCategoryId } from "@/lib/expenses/voice-parse-server";

describe("matchCategoryId", () => {
  const hints = [
    { id: "1", name: "طعام", flow: "expense" as const },
    { id: "2", name: "سلفة", flow: "expense" as const, special_key: "loan" },
    { id: "3", name: "مواصلات", flow: "expense" as const },
  ];

  it("matches exact Arabic category names", () => {
    expect(matchCategoryId("طعام", hints)).toBe("1");
    expect(matchCategoryId("سلفة", hints)).toBe("2");
  });

  it("maps everyday aliases onto the registered catalog name", () => {
    expect(matchCategoryId("أكل", hints)).toBe("1");
    expect(matchCategoryId("أوبر", hints)).toBe("3");
  });

  it("returns null when nothing matches", () => {
    expect(matchCategoryId("عقارات فضائية", hints)).toBeNull();
    expect(matchCategoryId("", hints)).toBeNull();
  });
});
