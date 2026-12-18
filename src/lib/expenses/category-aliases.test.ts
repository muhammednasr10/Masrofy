import { describe, expect, it } from "vitest";
import {
  matchAliasedCatalogCategoryId,
  queryContainsCategoryNeedle,
} from "@/lib/expenses/category-aliases";

describe("matchAliasedCatalogCategoryId", () => {
  const categories = [
    { id: "food", name: "طعام" },
    { id: "transport", name: "مواصلات" },
  ];

  it("maps everyday food words onto طعام", () => {
    expect(matchAliasedCatalogCategoryId("أكل", categories)).toBe("food");
    expect(matchAliasedCatalogCategoryId("اكل", categories)).toBe("food");
    expect(matchAliasedCatalogCategoryId("فطار", categories)).toBe("food");
    expect(matchAliasedCatalogCategoryId("شاورما", categories)).toBe("food");
  });

  it("maps transport slang onto مواصلات", () => {
    expect(matchAliasedCatalogCategoryId("أوبر", categories)).toBe("transport");
    expect(matchAliasedCatalogCategoryId("تاكسي", categories)).toBe("transport");
  });

  it("keeps an exact catalog name even when it is also an alias", () => {
    expect(
      matchAliasedCatalogCategoryId("أكل", [
        { id: "food", name: "طعام" },
        { id: "eat", name: "أكل" },
      ]),
    ).toBe("eat");
  });

  it("does not invent a match for unrelated names", () => {
    expect(matchAliasedCatalogCategoryId("عقارات فضائية", categories)).toBeNull();
    expect(matchAliasedCatalogCategoryId("طعم", categories)).toBeNull();
    expect(matchAliasedCatalogCategoryId("كافيه جديد", categories)).toBeNull();
  });
});

describe("queryContainsCategoryNeedle", () => {
  it("matches whole words and ignores unrelated substrings", () => {
    expect(queryContainsCategoryNeedle("اشتريت أكل بمية", "اكل")).toBe(true);
    expect(queryContainsCategoryNeedle("فاتورة كهرباء", "نت")).toBe(false);
  });
});
