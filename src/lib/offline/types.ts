import type { Category, Transaction, Wallet } from "@/lib/types/database";

export type OfflineTransaction = Transaction & {
  offlinePending?: boolean;
};

export type ExpensesCacheSnapshot = {
  userId: string;
  cachedAt: string;
  currency: string;
  categories: Category[];
  wallets: Wallet[];
  transactions: OfflineTransaction[];
  monthTransactions: OfflineTransaction[];
  balanceTransactions: Pick<
    Transaction,
    "id" | "wallet_id" | "amount" | "type" | "transfer_role" | "transaction_date"
  >[];
  monthStart: string;
  monthEnd: string;
};

export type InsertTransactionPayload = {
  wallet_id: string;
  category_id: string | null;
  amount: number;
  type: Transaction["type"];
  note: string | null;
  transaction_date: string;
};

export type UpdateTransactionPayload = InsertTransactionPayload & {
  transactionId: string;
};

export type DeleteTransactionPayload = {
  transactionId: string;
};

export type WalletTransferPayload = {
  fromWalletId: string;
  toWalletId: string;
  amount: number;
  note: string | null;
  transactionDate: string;
};

type SyncQueueItemBase = {
  id: string;
  userId: string;
  clientTransactionId: string;
  status: "pending" | "failed";
  errorMessage: string | null;
  createdAt: string;
};

export type SyncQueueItem =
  | (SyncQueueItemBase & {
      type: "insert_transaction";
      payload: InsertTransactionPayload;
    })
  | (SyncQueueItemBase & {
      type: "update_transaction";
      payload: UpdateTransactionPayload;
    })
  | (SyncQueueItemBase & {
      type: "delete_transaction";
      payload: DeleteTransactionPayload;
    })
  | (SyncQueueItemBase & {
      type: "wallet_transfer";
      payload: WalletTransferPayload;
    });
