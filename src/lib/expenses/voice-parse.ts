import { createTransactionDraftLine, type TransactionDraftLine } from "@/lib/expenses/batch-draft";
import { parseTranscriptLocally } from "@/lib/expenses/voice-parse-local";
import type { ParsedVoiceTransaction, VoiceCategoryHint } from "@/lib/expenses/voice-parse-types";
import type { Category } from "@/lib/types/database";

export type VoiceParseClientResult = {
  transcript: string;
  transactions: ParsedVoiceTransaction[];
  drafts: TransactionDraftLine[];
};

export function voiceTransactionsToDrafts(
  transactions: ParsedVoiceTransaction[],
): TransactionDraftLine[] {
  if (transactions.length === 0) {
    return [createTransactionDraftLine()];
  }

  return transactions.map((transaction) => ({
    ...createTransactionDraftLine(transaction.type),
    categoryId: transaction.categoryId ?? "",
    categoryName: transaction.categoryName,
    amount: String(transaction.amount),
    note: transaction.note ?? "",
    transactionDate: transaction.transactionDate ?? undefined,
  }));
}

function toHints(categories: Category[]): VoiceCategoryHint[] {
  return categories.map((category) => ({
    id: category.id,
    name: category.name,
    parent_category_id: category.parent_category_id,
    flow: category.flow,
    special_key: category.special_key ?? null,
  }));
}

export function parseVoiceTranscriptLocally(input: {
  transcript: string;
  categories: Category[];
}): VoiceParseClientResult {
  const transcript = input.transcript.trim();
  const transactions = parseTranscriptLocally(transcript, toHints(input.categories));

  return {
    transcript,
    transactions,
    drafts: voiceTransactionsToDrafts(transactions),
  };
}
