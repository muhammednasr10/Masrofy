import type {
  DeleteTransactionPayload,
  InsertTransactionPayload,
  SyncQueueItem,
  UpdateTransactionPayload,
} from "@/lib/offline/types";
import { getOfflineDb } from "@/lib/offline/db";

export async function enqueueTransactionInsert(
  userId: string,
  clientTransactionId: string,
  payload: InsertTransactionPayload,
) {
  const db = getOfflineDb();
  const item: SyncQueueItem = {
    id: crypto.randomUUID(),
    userId,
    type: "insert_transaction",
    clientTransactionId,
    payload,
    status: "pending",
    errorMessage: null,
    createdAt: new Date().toISOString(),
  };

  await db.syncQueue.put(item);
  return item;
}

export async function enqueueTransactionUpdate(
  userId: string,
  payload: UpdateTransactionPayload,
) {
  const db = getOfflineDb();
  const existing = await db.syncQueue
    .where("userId")
    .equals(userId)
    .filter(
      (item) =>
        item.status === "pending" &&
        ((item.type === "insert_transaction" && item.clientTransactionId === payload.transactionId) ||
          (item.type === "update_transaction" && item.payload.transactionId === payload.transactionId)),
    )
    .first();

  // Editing a not-yet-synced insert should mutate that insert instead of queuing an update.
  if (existing?.type === "insert_transaction") {
    await db.syncQueue.update(existing.id, {
      payload: {
        wallet_id: payload.wallet_id,
        category_id: payload.category_id,
        amount: payload.amount,
        type: payload.type,
        note: payload.note,
        transaction_date: payload.transaction_date,
      },
      status: "pending",
      errorMessage: null,
    });
    return existing;
  }

  if (existing?.type === "update_transaction") {
    await db.syncQueue.update(existing.id, {
      payload,
      status: "pending",
      errorMessage: null,
    });
    return existing;
  }

  const item: SyncQueueItem = {
    id: crypto.randomUUID(),
    userId,
    type: "update_transaction",
    clientTransactionId: payload.transactionId,
    payload,
    status: "pending",
    errorMessage: null,
    createdAt: new Date().toISOString(),
  };

  await db.syncQueue.put(item);
  return item;
}

export async function enqueueTransactionDelete(
  userId: string,
  payload: DeleteTransactionPayload,
) {
  const db = getOfflineDb();
  const related = await db.syncQueue
    .where("userId")
    .equals(userId)
    .filter(
      (item) =>
        item.status === "pending" &&
        ((item.type === "insert_transaction" && item.clientTransactionId === payload.transactionId) ||
          (item.type === "update_transaction" &&
            item.payload.transactionId === payload.transactionId) ||
          (item.type === "delete_transaction" &&
            item.payload.transactionId === payload.transactionId)),
    )
    .toArray();

  // Deleting a local-only insert cancels the insert — nothing to sync later.
  const pendingInsert = related.find((item) => item.type === "insert_transaction");
  if (pendingInsert) {
    await Promise.all(related.map((item) => db.syncQueue.delete(item.id)));
    return null;
  }

  await Promise.all(
    related
      .filter((item) => item.type === "update_transaction" || item.type === "delete_transaction")
      .map((item) => db.syncQueue.delete(item.id)),
  );

  const item: SyncQueueItem = {
    id: crypto.randomUUID(),
    userId,
    type: "delete_transaction",
    clientTransactionId: payload.transactionId,
    payload,
    status: "pending",
    errorMessage: null,
    createdAt: new Date().toISOString(),
  };

  await db.syncQueue.put(item);
  return item;
}

async function listSyncItemsByStatus(userId: string, status: SyncQueueItem["status"]) {
  const db = getOfflineDb();
  return db.syncQueue
    .where("userId")
    .equals(userId)
    .filter((item) => item.status === status)
    .sortBy("createdAt");
}

export async function listPendingSyncItems(userId: string) {
  return listSyncItemsByStatus(userId, "pending");
}

export async function listFailedSyncItems(userId: string) {
  return listSyncItemsByStatus(userId, "failed");
}

export async function countPendingSyncItems(userId: string) {
  const items = await listPendingSyncItems(userId);
  return items.length;
}

export async function removeSyncItem(id: string) {
  const db = getOfflineDb();
  await db.syncQueue.delete(id);
}

export async function markSyncItemFailed(id: string, errorMessage: string) {
  const db = getOfflineDb();
  await db.syncQueue.update(id, {
    status: "failed",
    errorMessage,
  });
}

export async function retryFailedSyncItems(userId: string) {
  const db = getOfflineDb();
  const failedItems = await listFailedSyncItems(userId);

  await Promise.all(
    failedItems.map((item) =>
      db.syncQueue.update(item.id, {
        status: "pending",
        errorMessage: null,
      }),
    ),
  );
}
