import { describe, expect, it } from "vitest";
import {
  categoryMatchesTransactionFlow,
  debtDirectionForLoanTransaction,
  getLoanCategoryKind,
} from "@/lib/debts/loan-categories";

describe("loan categories", () => {
  it("detects by special_key only", () => {
    expect(getLoanCategoryKind({ name: "سلفة", special_key: "loan" })).toBe("loan");
    expect(getLoanCategoryKind({ name: "قرض شخصي", special_key: "loan_repay" })).toBe(
      "loan_repay",
    );
    expect(getLoanCategoryKind({ name: "سلفة", special_key: null })).toBeNull();
    expect(getLoanCategoryKind({ name: "رد السلفة" })).toBeNull();
    expect(getLoanCategoryKind({ name: "طعام" })).toBeNull();
  });

  it("maps transaction type to debt direction", () => {
    expect(debtDirectionForLoanTransaction("loan", "expense")).toBe("owed_to_me");
    expect(debtDirectionForLoanTransaction("loan", "income")).toBe("i_owe");
    expect(debtDirectionForLoanTransaction("loan_repay", "expense")).toBe("i_owe");
    expect(debtDirectionForLoanTransaction("loan_repay", "income")).toBe("owed_to_me");
  });

  it("keeps loan categories available for both flows", () => {
    expect(
      categoryMatchesTransactionFlow({ name: "سلفة", flow: "expense", special_key: "loan" }, "income"),
    ).toBe(true);
    expect(
      categoryMatchesTransactionFlow({ name: "طعام", flow: "expense" }, "income"),
    ).toBe(false);
  });
});
