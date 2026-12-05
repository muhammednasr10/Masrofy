import type {
  ImageCategoryHint,
  ParsedImageTransaction,
} from "@/lib/expenses/image-parse-types";
import { collectReceiptLineHits } from "@/lib/expenses/image-receipt-amount";
import { selectTransactionsFromHits } from "@/lib/expenses/image-receipt-select";
import {
  normalizeReceiptText,
  shouldSkipReceiptLine,
} from "@/lib/expenses/image-receipt-text";

export { normalizeReceiptText } from "@/lib/expenses/image-receipt-text";

/**
 * Parse OCR text from a receipt/list into expense draft rows.
 * Designed for noisy Tesseract output (line-oriented amounts).
 */
export function parseReceiptOcrText(
  rawText: string,
  hints: ImageCategoryHint[],
): { transactions: ParsedImageTransaction[]; warnings: string[] } {
  const text = normalizeReceiptText(rawText);

  if (!text) {
    return {
      transactions: [],
      warnings: ["مفيش نص واضح في الصورة. جرّب صورة أوضح أو أقرب للكاميرا."],
    };
  }

  const lines = text
    .split(/\n+/)
    .map((line) => line.trim())
    .filter((line) => line.length >= 2 && !shouldSkipReceiptLine(line));

  const hits = collectReceiptLineHits(lines);
  return selectTransactionsFromHits(hits, hints);
}
