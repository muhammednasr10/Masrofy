import { beforeEach, describe, expect, it } from "vitest";
import {
  clearCategoryMemory,
  recallCategoryMapping,
  rememberCategoryMapping,
} from "@/lib/expenses/category-memory";

describe("category memory", () => {
  beforeEach(() => {
    clearCategoryMemory();
  });

  it("remembers and recalls corrected labels", () => {
    rememberCategoryMapping("أكل", "food");
    expect(recallCategoryMapping("أكل")).toBe("food");
    expect(recallCategoryMapping("اكل")).toBe("food");
  });
});
