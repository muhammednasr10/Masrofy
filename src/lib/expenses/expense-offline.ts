import {
  appendTransactionToSnapshot,
  removeTransactionFromSnapshot,
  updateTransactionInSnapshot,
  type ExpensesPageSnapshot,
} from "@/lib/expenses/append-transaction";
import {
  buildLocalTransaction,
  enqueueTransactionDelete,
  enqueueTransactionInsert,
  enqueueTransactionUpdate,
  type OfflineTransaction,
} from "@/lib/offline";
import type { Category } from "@/lib/types/database";

type OfflineExpensesSnapshot = ExpensesPageSnapshot & {
  monthStart: string;
  monthEnd: string;
};

type TransactionFields = {
  wallet_id: string;
  category_id: string | null;
  amount: number;
  type: OfflineTransaction["type"];
  note: string | null;
  transaction_date: string;
};

export async function saveOfflineTransactionInsert(input: {
  userId: string;
  payload: TransactionFields;
  categories: Category[];
  snapshot: OfflineExpensesSnapshot;
}) {
  const clientTransactionId = crypto.randomUUID();
  await enqueueTransactionInsert(input.userId, clientTransactionId, input.payload);
  return buildLocalTransaction(
    input.userId,
    clientTransactionId,
    input.payload,
    input.categories,
    input.snapshot.wallets,
  );
}

export async function saveOfflineTransactionUpdate(input: {
  userId: string;
  transactionId: string;
  payload: TransactionFields;
  categories: Category[];
  snapshot: OfflineExpensesSnapshot;
}) {
  await enqueueTransactionUpdate(input.userId, {
    transactionId: input.transactionId,
    ...input.payload,
  });

  const localUpdated = buildLocalTransaction(
    input.userId,
    input.transactionId,
    input.payload,
    input.categories,
    input.snapshot.wallets,
  );

  return updateTransactionInSnapshot(
    input.snapshot,
    localUpdated,
    input.snapshot.monthStart,
    input.snapshot.monthEnd,
  );
}

export async function saveOfflineTransactionDeletes(input: {
  userId: string;
  transactionIds: string[];
  snapshot: OfflineExpensesSnapshot;
}) {
  for (const transactionId of input.transactionIds) {
    await enqueueTransactionDelete(input.userId, { transactionId });
  }

  let nextSnapshot = input.snapshot;
  for (const transactionId of input.transactionIds) {
    nextSnapshot = removeTransactionFromSnapshot(nextSnapshot, transactionId);
  }
  return nextSnapshot;
}

export async function saveOfflineTransactionInserts(input: {
  userId: string;
  payloads: TransactionFields[];
  categories: Category[];
  snapshot: OfflineExpensesSnapshot;
}) {
  let nextSnapshot = input.snapshot;

  for (const payload of input.payloads) {
    const localTransaction = await saveOfflineTransactionInsert({
      userId: input.userId,
      payload,
      categories: input.categories,
      snapshot: nextSnapshot,
    });

    nextSnapshot = {
      ...nextSnapshot,
      ...appendTransactionToSnapshot(
        nextSnapshot,
        localTransaction,
        input.snapshot.monthStart,
        input.snapshot.monthEnd,
      ),
    };
  }

  return nextSnapshot;
}
