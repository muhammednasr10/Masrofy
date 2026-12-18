import { createTransactionDraftLine, type TransactionDraftLine } from "@/lib/expenses/batch-draft";
import {
  normalizeCategoryLabel,
  resolveDraftCategoryIds,
} from "@/lib/expenses/draft-category-resolution";
import { localizeExpenseNote } from "@/lib/expenses/message-keys";
import type { ImageCategoryHint, ParsedImageTransaction } from "@/lib/expenses/image-parse-types";
import type { Category, Wallet } from "@/lib/types/database";
import type { Translator } from "@/i18n/translate";

export function categoriesToImageHints(categories: Category[]): ImageCategoryHint[] {
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    parent_category_id: category.parent_category_id,
    flow: category.flow,
    special_key: category.special_key ?? null,
  }));
}

function matchWalletId(walletName: string | null, wallets: Wallet[]) {
  if (!walletName?.trim() || wallets.length === 0) {
    return undefined;
  }

  const query = normalizeCategoryLabel(walletName);
  const exact = wallets.find((wallet) => normalizeCategoryLabel(wallet.name) === query);
  return exact?.id;
}

export function imageTransactionsToDrafts(
  transactions: ParsedImageTransaction[],
  options?: { wallets?: Wallet[] },
): TransactionDraftLine[] {
  if (transactions.length === 0) {
    return [createTransactionDraftLine()];
  }

  const wallets = options?.wallets ?? [];

  return transactions.map((transaction) => {
    const walletId = matchWalletId(transaction.walletName, wallets);
    const noteParts = [transaction.note?.trim() || ""];
    if (transaction.walletName && !walletId) {
      noteParts.push(`expenses.imageWalletNote|${transaction.walletName}`);
    }

    return {
      ...createTransactionDraftLine(transaction.type),
      categoryId: transaction.categoryId ?? "",
      categoryName: transaction.categoryName,
      amount:
        transaction.amountNeedsReview || transaction.amount == null
          ? ""
          : String(transaction.amount),
      amountNeedsReview: transaction.amountNeedsReview || transaction.amount == null,
      note: noteParts.filter(Boolean).join(" — "),
      transactionDate: transaction.transactionDate ?? undefined,
      walletId,
    };
  });
}

export function prepareImageDrafts(
  transactions: ParsedImageTransaction[],
  categories: Category[],
  wallets: Wallet[] = [],
  t?: Translator,
) {
  const drafts = resolveDraftCategoryIds(
    imageTransactionsToDrafts(transactions, { wallets }),
    categories,
  );

  if (!t) {
    return drafts;
  }

  return drafts.map((draft) => ({
    ...draft,
    note: localizeExpenseNote(draft.note, t),
  }));
}
