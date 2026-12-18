import type { InsertTransactionPayload, UpdateTransactionPayload } from "@/lib/offline/types";

export function toInsertTransactionPayload(
  payload: InsertTransactionPayload | UpdateTransactionPayload,
): InsertTransactionPayload {
  return {
    wallet_id: payload.wallet_id,
    category_id: payload.category_id,
    amount: payload.amount,
    type: payload.type,
    note: payload.note,
    transaction_date: payload.transaction_date,
  };
}
