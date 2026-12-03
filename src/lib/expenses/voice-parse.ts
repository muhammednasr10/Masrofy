import { createTransactionDraftLine, type TransactionDraftLine } from "@/lib/expenses/batch-draft";
import type { ParsedVoiceTransaction } from "@/lib/expenses/voice-parse-types";
import { extensionForMimeType } from "@/lib/expenses/voice-record";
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
    amount: String(transaction.amount),
    note: transaction.note ?? "",
  }));
}

export async function parseVoiceExpenseRecording(input: {
  blob: Blob;
  accessToken: string;
  categories: Category[];
}): Promise<VoiceParseClientResult> {
  const mimeType = input.blob.type || "audio/webm";
  const filename = `voice.${extensionForMimeType(mimeType)}`;
  const form = new FormData();
  form.append("audio", input.blob, filename);
  form.append(
    "categories",
    JSON.stringify(
      input.categories.map((category) => ({
        id: category.id,
        name: category.name,
        parent_category_id: category.parent_category_id,
        flow: category.flow,
        special_key: category.special_key ?? null,
      })),
    ),
  );

  const response = await fetch("/api/expenses/parse-voice", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${input.accessToken}`,
    },
    body: form,
  });

  const rawText = await response.text();
  let payload: {
    transcript?: string;
    transactions?: ParsedVoiceTransaction[];
    error?: string;
  } | null = null;

  try {
    payload = rawText ? (JSON.parse(rawText) as typeof payload) : null;
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const fallback =
      rawText && rawText.length < 200
        ? rawText
        : `تعذر تحليل التسجيل (رمز ${response.status}).`;
    throw new Error(payload?.error?.trim() || fallback);
  }

  const transactions = Array.isArray(payload?.transactions) ? payload.transactions : [];
  const transcript = payload?.transcript?.trim() ?? "";

  return {
    transcript,
    transactions,
    drafts: voiceTransactionsToDrafts(transactions),
  };
}
