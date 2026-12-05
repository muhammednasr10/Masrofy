import type { TransactionType } from "@/lib/types/database";

/** Transfers and custody rows move wallet cash without counting as income/expense. */
export function isBudgetNeutralType(type: TransactionType | string | null | undefined) {
  return type === "transfer" || type === "custody";
}
