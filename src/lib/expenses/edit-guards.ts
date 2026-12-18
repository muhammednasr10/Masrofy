import type { OfflineTransaction } from "@/lib/offline";

export type ExpenseEditBlockReason =
  | "expenses.errEditCustodyBlocked"
  | "expenses.errEditTransferBlocked"
  | "expenses.errEditOfflinePending"
  | null;

export function getExpenseEditBlockReason(
  transaction: Pick<OfflineTransaction, "type" | "offlinePending">,
): ExpenseEditBlockReason {
  if (transaction.type === "custody") {
    return "expenses.errEditCustodyBlocked";
  }

  if (transaction.type === "transfer") {
    return "expenses.errEditTransferBlocked";
  }

  if (transaction.offlinePending) {
    return "expenses.errEditOfflinePending";
  }

  return null;
}
