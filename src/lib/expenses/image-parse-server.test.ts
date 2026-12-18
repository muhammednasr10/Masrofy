import { describe, expect, it } from "vitest";
import {
  normalizeImageLlmRows,
  toParsedImageTransactions,
} from "@/lib/expenses/image-parse-server";
import { validateImageUpload } from "@/lib/expenses/image-parse-shared";

describe("validateImageUpload", () => {
  it("accepts jpeg/png/webp under 4MB", () => {
    expect(validateImageUpload({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(validateImageUpload({ type: "image/png", size: 1000 })).toBeNull();
    expect(validateImageUpload({ type: "image/webp", size: 1000 })).toBeNull();
  });

  it("rejects bad types and oversized files", () => {
    expect(validateImageUpload({ type: "image/gif", size: 1000 })).toBe("expenses.errImageType");
    expect(validateImageUpload({ type: "image/png", size: 5 * 1024 * 1024 })).toBe(
      "expenses.errImageTooLarge",
    );
  });
});

describe("toParsedImageTransactions", () => {
  const hints = [
    { id: "food", name: "طعام" },
    { id: "fuel", name: "بنزين" },
  ];

  it("drops totals/headers and keeps unclear amounts for review", () => {
    const rows = normalizeImageLlmRows({
      transactions: [
        { type: "expense", amount: 120, categoryName: "طعام", note: "غداء" },
        { type: "expense", amount: 500, categoryName: "الإجمالي", isTotalOrHeader: true },
        { type: "expense", amount: null, amountUnclear: true, categoryName: "بنزين" },
        { type: "income", amount: "abc", categoryName: "راتب" },
      ],
    });

    const parsed = toParsedImageTransactions(rows, hints);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toMatchObject({
      amount: 120,
      amountNeedsReview: false,
      categoryId: "food",
      categoryName: "طعام",
    });
    expect(parsed[1]).toMatchObject({
      amount: null,
      amountNeedsReview: true,
      categoryId: "fuel",
    });
    expect(parsed[2].amountNeedsReview).toBe(true);
    expect(parsed[2].categoryName).toBe("راتب");
  });

  it("maps receipt aliases such as أكل onto طعام", () => {
    const parsed = toParsedImageTransactions(
      [{ type: "expense", amount: 80, categoryName: "أكل", note: "شاورما" }],
      hints,
    );
    expect(parsed[0]?.categoryId).toBe("food");
    expect(parsed[0]?.categoryName).toBe("طعام");
  });

  it("does not invent amounts for empty amount fields", () => {
    const parsed = toParsedImageTransactions(
      [{ type: "expense", amount: "", categoryName: "مواصلات" }],
      hints,
    );
    expect(parsed[0].amount).toBeNull();
    expect(parsed[0].amountNeedsReview).toBe(true);
  });
});
