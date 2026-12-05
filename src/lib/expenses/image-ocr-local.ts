import { parseTranscriptLocally } from "@/lib/expenses/voice-parse-local";
import type {
  ImageCategoryHint,
  ImageParseResult,
  ParsedImageTransaction,
} from "@/lib/expenses/image-parse-types";

function normalizeOcrText(text: string) {
  return text
    .replace(/\u200f|\u200e/g, "")
    .replace(/[|]/g, " ")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function toImageTransactions(
  hints: ImageCategoryHint[],
  transcript: string,
): ParsedImageTransaction[] {
  const rows = parseTranscriptLocally(transcript, hints);

  return rows.map((row) => ({
    type: row.type,
    amount: row.amount,
    amountNeedsReview: false,
    categoryId: row.categoryId,
    categoryName: row.categoryName,
    note: row.note,
    transactionDate: null,
    walletName: null,
  }));
}

/**
 * Free on-device OCR (Tesseract) + local amount/category parsing.
 * No OpenAI / server credits required.
 */
export async function parseExpenseImageLocally(input: {
  file: File | Blob;
  categories: ImageCategoryHint[];
  onProgress?: (percent: number) => void;
}): Promise<ImageParseResult & { transcript: string }> {
  const { createWorker } = await import("tesseract.js");
  const worker = await createWorker("ara+eng", 1, {
    logger: (message) => {
      if (message.status === "recognizing text" && typeof message.progress === "number") {
        input.onProgress?.(Math.round(message.progress * 100));
      }
    },
  });

  let rawText = "";

  try {
    const result = await worker.recognize(input.file);
    rawText = normalizeOcrText(result.data.text || "");
  } finally {
    await worker.terminate();
  }

  const warnings: string[] = [];

  if (!rawText) {
    return {
      transcript: "",
      transactions: [],
      warnings: ["مفيش نص واضح في الصورة. جرّب صورة أوضح أو إضاءة أحسن."],
    };
  }

  // Prefer line-joined text so multi-item receipts still split on amounts.
  const flattened = rawText.replace(/\n+/g, " و ");
  let transactions = toImageTransactions(input.categories, flattened);

  if (transactions.length === 0) {
    transactions = toImageTransactions(input.categories, rawText);
  }

  if (transactions.length === 0) {
    warnings.push(
      "قرأنا النص لكن مقدرناش نطلع مبالغ/فئات بوضوح. راجع النص وعدّل يدويًا لو لزم.",
    );
    warnings.push(rawText.slice(0, 280));
  } else if (transactions.some((row) => !row.categoryId)) {
    warnings.push("بعض السطور من غير فئة واضحة — راجعها قبل الحفظ.");
  }

  return { transcript: rawText, transactions, warnings };
}
