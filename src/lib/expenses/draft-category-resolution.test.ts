import { describe, expect, it } from "vitest";
import {
  applyCategoryConsentDecision,
  collectUnresolvedCategoryNames,
  matchExtractedCategoryName,
  normalizeCategoryLabel,
  resolveDraftCategoryIds,
} from "@/lib/expenses/draft-category-resolution";

describe("normalizeCategoryLabel", () => {
  it("collapses Arabic spacing and alef variants", () => {
    expect(normalizeCategoryLabel("  أكل   ")).toBe(normalizeCategoryLabel("اكل"));
    expect(normalizeCategoryLabel("مواصلات  عامة")).toBe("مواصلات عامه");
  });
});

describe("matchExtractedCategoryName", () => {
  const categories = [
    { id: "food", name: "طعام" },
    { id: "transport", name: "مواصلات" },
    { id: "falafel", name: "طعمية" },
    { id: "rent", name: "إيجار" },
  ];

  it("matches exact names with alef/spacing tolerance", () => {
    expect(matchExtractedCategoryName("طعام", categories)).toBe("food");
    expect(matchExtractedCategoryName("ايجار", categories)).toBe("rent");
    expect(matchExtractedCategoryName("  مواصلات ", categories)).toBe("transport");
  });

  it("does not merge distinct categories on weak similarity", () => {
    expect(matchExtractedCategoryName("طعم", categories)).toBeNull();
    expect(matchExtractedCategoryName("مواصل", categories)).toBeNull();
    expect(matchExtractedCategoryName("عقارات فضائية", categories)).toBeNull();
  });
});

describe("resolveDraftCategoryIds + consent", () => {
  const categories = [
    { id: "food", name: "طعام" },
    { id: "fuel", name: "بنزين" },
  ];

  it("fills matched ids and leaves missing names for consent", () => {
    const resolved = resolveDraftCategoryIds(
      [
        { id: "1", categoryId: "", categoryName: "طعام", amount: "10" },
        { id: "2", categoryId: "", categoryName: "كافيه جديد", amount: "20" },
        { id: "3", categoryId: "", categoryName: "كافيه جديد", amount: "5" },
      ],
      categories,
    );

    expect(resolved[0].categoryId).toBe("food");
    expect(collectUnresolvedCategoryNames(resolved)).toEqual(["كافيه جديد"]);
  });

  it("links everyday aliases such as أكل to the registered طعام category", () => {
    const resolved = resolveDraftCategoryIds(
      [{ id: "1", categoryId: "", categoryName: "أكل", amount: "120" }],
      categories,
    );

    expect(resolved[0].categoryId).toBe("food");
    expect(resolved[0].categoryName).toBe("طعام");
    expect(collectUnresolvedCategoryNames(resolved)).toEqual([]);
  });

  it("asks once per name and applies create/link/exclude to all matching rows", () => {
    const drafts: Array<{
      id: string;
      categoryId: string;
      categoryName?: string | null;
      excluded?: boolean;
    }> = [
      { id: "1", categoryId: "", categoryName: "كافيه" },
      { id: "2", categoryId: "", categoryName: "كافيه" },
      { id: "3", categoryId: "food", categoryName: "طعام" },
    ];

    const linked = applyCategoryConsentDecision(drafts, "كافيه", {
      action: "link",
      categoryId: "cafe-1",
    });
    expect(linked[0].categoryId).toBe("cafe-1");
    expect(linked[1].categoryId).toBe("cafe-1");
    expect(linked[2].categoryId).toBe("food");

    const excluded = applyCategoryConsentDecision(drafts, "كافيه", { action: "exclude" });
    expect(excluded[0].excluded).toBe(true);
    expect(excluded[1].excluded).toBe(true);
    expect(excluded[2].excluded).toBeFalsy();
  });

  it("uses remembered corrections when resolving later drafts", async () => {
    const { rememberCategoryMapping, clearCategoryMemory } = await import(
      "@/lib/expenses/category-memory"
    );
    clearCategoryMemory();
    rememberCategoryMapping("كافيه جديد", "food");

    const resolved = resolveDraftCategoryIds(
      [{ id: "1", categoryId: "", categoryName: "كافيه جديد", amount: "20" }],
      categories,
    );

    expect(resolved[0].categoryId).toBe("food");
    clearCategoryMemory();
  });
});
