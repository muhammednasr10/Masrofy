import type { SyncQueueItem } from "@/lib/offline/types";

export function syncItemTransactionId(item: SyncQueueItem) {
  if (item.type === "insert_transaction" || item.type === "wallet_transfer") {
    return item.clientTransactionId;
  }

  return item.payload.transactionId;
}

export function isPendingItemForTransaction(item: SyncQueueItem, transactionId: string) {
  return item.status === "pending" && syncItemTransactionId(item) === transactionId;
}
