import { isCustodyLinkedCategory } from "@/lib/custody/custody-categories";
import type { DebtDirection } from "@/lib/debts/balance";
import type { Category, CategoryFlow, TransactionType } from "@/lib/types/database";

export const LOAN_CATEGORY_NAME = "سلفة";
export const LOAN_REPAY_CATEGORY_NAME = "رد السلفة";

export type LoanCategoryKind = "loan" | "loan_repay";

export function getLoanCategoryKind(
  category: Pick<Category, "name"> & { special_key?: string | null } | null | undefined,
): LoanCategoryKind | null {
  if (!category) {
    return null;
  }

  if (category.special_key === "loan" || category.special_key === "loan_repay") {
    return category.special_key;
  }

  const name = category.name.trim();
  if (name === LOAN_CATEGORY_NAME) {
    return "loan";
  }
  if (name === LOAN_REPAY_CATEGORY_NAME) {
    return "loan_repay";
  }

  return null;
}

export function isLoanLinkedCategory(
  category: Pick<Category, "name"> & { special_key?: string | null } | null | undefined,
) {
  return getLoanCategoryKind(category) !== null;
}

/** Loan/custody cats stay selectable for both income and expense even if stored as expense flow. */
export function categoryMatchesTransactionFlow(
  category: Pick<Category, "name"> & { flow?: CategoryFlow | null; special_key?: string | null },
  type: Extract<TransactionType, "income" | "expense">,
) {
  if (isLoanLinkedCategory(category) || isCustodyLinkedCategory(category)) {
    return true;
  }

  if (type === "income") {
    return category.flow === "income";
  }

  return category.flow !== "income";
}

export function debtDirectionForLoanTransaction(
  kind: LoanCategoryKind,
  type: Extract<TransactionType, "income" | "expense">,
): DebtDirection {
  if (kind === "loan") {
    return type === "expense" ? "owed_to_me" : "i_owe";
  }

  return type === "expense" ? "i_owe" : "owed_to_me";
}

export function loanTransactionNote(partyName: string) {
  return partyName.trim();
}
