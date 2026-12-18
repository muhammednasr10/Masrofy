import type { Category, CategoryFlow, TransactionType } from "@/lib/types/database";

export const CUSTODY_CATEGORY_NAME = "أمانة";
export const CUSTODY_RETURN_CATEGORY_NAME = "رد الأمانة";

export type CustodyCategoryKind = "custody" | "custody_return";

export function getCustodyCategoryKind(
  category: Pick<Category, "name"> & { special_key?: string | null } | null | undefined,
): CustodyCategoryKind | null {
  if (!category) {
    return null;
  }

  // Runtime detection is special_key-only so renamed Arabic labels don't false-positive.
  if (category.special_key === "custody" || category.special_key === "custody_return") {
    return category.special_key;
  }

  return null;
}

export function isCustodyLinkedCategory(
  category: Pick<Category, "name"> & { special_key?: string | null } | null | undefined,
) {
  return getCustodyCategoryKind(category) !== null;
}

export function custodyTransactionNote(partyName: string) {
  return partyName.trim();
}

/** Custody cats stay selectable for both income and expense like loan cats. */
export function custodyCategoryMatchesFlow(
  category: Pick<Category, "name"> & { flow?: CategoryFlow | null; special_key?: string | null },
  _type: Extract<TransactionType, "income" | "expense">,
) {
  return isCustodyLinkedCategory(category);
}
