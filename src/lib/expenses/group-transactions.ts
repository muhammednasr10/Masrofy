import { compareTransactionsNewestFirst } from "@/lib/expenses/sort-transactions";
import { roundMoney } from "@/lib/utils/money";
import type { OfflineTransaction } from "@/lib/offline/types";

export type TransferPairInfo = {
  fromWalletId: string | null;
  toWalletId: string | null;
  fromWalletLabel: string;
  toWalletLabel: string;
};

export type GroupedTransactionRow = OfflineTransaction & {
  /** All transaction ids represented by this row (newest first). */
  groupIds: string[];
  groupCount: number;
  /** Present when two transfer legs were collapsed into one display row. */
  transferPair?: TransferPairInfo;
};

function walletLabel(transaction: OfflineTransaction) {
  const icon = transaction.wallets?.icon?.trim() ?? "";
  const name = transaction.wallets?.name?.trim() ?? "";
  return `${icon} ${name}`.trim() || "—";
}

function groupKey(transaction: OfflineTransaction) {
  return [
    transaction.transaction_date.slice(0, 10),
    transaction.category_id ?? "",
    transaction.type,
    transaction.wallet_id,
  ].join("|");
}

function collapseIdenticalBucket(bucket: OfflineTransaction[]): GroupedTransactionRow {
  const ordered = [...bucket].sort(compareTransactionsNewestFirst);
  const primary = ordered[0];
  const amount = roundMoney(
    ordered.reduce((sum, transaction) => sum + Number(transaction.amount), 0),
  );
  const notes = ordered
    .map((transaction) => transaction.note?.trim() ?? "")
    .filter(Boolean);
  const uniqueNotes = [...new Set(notes)];

  return {
    ...primary,
    amount,
    note: uniqueNotes.length > 0 ? uniqueNotes.join(" · ") : primary.note,
    groupIds: ordered.map((transaction) => transaction.id),
    groupCount: ordered.length,
    offlinePending: ordered.some((transaction) => transaction.offlinePending),
  };
}

function collapseTransferPair(legs: OfflineTransaction[]): GroupedTransactionRow {
  const ordered = [...legs].sort(compareTransactionsNewestFirst);
  const outLeg = ordered.find((leg) => leg.transfer_role === "out") ?? ordered[0];
  const inLeg = ordered.find((leg) => leg.transfer_role === "in") ?? ordered[1] ?? ordered[0];
  const notes = ordered
    .map((leg) => leg.note?.trim() ?? "")
    .filter(Boolean);
  const uniqueNotes = [...new Set(notes)];

  return {
    ...outLeg,
    // Neutral display amount — one transfer, not two cash flows.
    amount: roundMoney(Number(outLeg.amount)),
    transfer_role: null,
    note: uniqueNotes.length > 0 ? uniqueNotes.join(" · ") : outLeg.note,
    wallets: outLeg.wallets,
    groupIds: ordered.map((leg) => leg.id),
    groupCount: ordered.length,
    offlinePending: ordered.some((leg) => leg.offlinePending),
    transferPair: {
      fromWalletId: outLeg.wallet_id,
      toWalletId: inLeg.wallet_id,
      fromWalletLabel: walletLabel(outLeg),
      toWalletLabel: walletLabel(inLeg),
    },
  };
}

/**
 * Collapse rows that share the same date, category, type, and wallet into one
 * display row with a summed amount. Transfer out/in legs with the same
 * internal_transfer_id collapse into a single transfer row.
 */
export function groupIdenticalTransactions(
  transactions: OfflineTransaction[],
): GroupedTransactionRow[] {
  const transferBuckets = new Map<string, OfflineTransaction[]>();
  const otherTransactions: OfflineTransaction[] = [];

  for (const transaction of transactions) {
    if (transaction.type === "transfer" && transaction.internal_transfer_id) {
      const key = transaction.internal_transfer_id;
      const bucket = transferBuckets.get(key);
      if (bucket) {
        bucket.push(transaction);
      } else {
        transferBuckets.set(key, [transaction]);
      }
      continue;
    }

    otherTransactions.push(transaction);
  }

  const rows: GroupedTransactionRow[] = [];

  for (const bucket of transferBuckets.values()) {
    if (bucket.length >= 2) {
      rows.push(collapseTransferPair(bucket));
    } else {
      // Orphan leg — still show, but without pair metadata.
      rows.push(collapseIdenticalBucket(bucket));
    }
  }

  const identicalGroups = new Map<string, OfflineTransaction[]>();
  for (const transaction of otherTransactions) {
    const key = groupKey(transaction);
    const bucket = identicalGroups.get(key);
    if (bucket) {
      bucket.push(transaction);
    } else {
      identicalGroups.set(key, [transaction]);
    }
  }

  for (const bucket of identicalGroups.values()) {
    rows.push(collapseIdenticalBucket(bucket));
  }

  return rows.sort(compareTransactionsNewestFirst);
}
