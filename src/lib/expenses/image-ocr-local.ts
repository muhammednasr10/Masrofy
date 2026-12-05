import { preprocessImageForOcr } from "@/lib/expenses/image-ocr-preprocess";
import { recognizeReceiptText } from "@/lib/expenses/image-ocr-recognize";
import { parseReceiptOcrText } from "@/lib/expenses/image-receipt-parse";
import type {
  ImageCategoryHint,
  ImageParseResult,
} from "@/lib/expenses/image-parse-types";

/**
 * Free on-device OCR (Tesseract) + receipt-oriented local parsing.
 * No OpenAI / server credits required.
 */
export async function parseExpenseImageLocally(input: {
  file: File | Blob;
  categories: ImageCategoryHint[];
  onProgress?: (percent: number) => void;
}): Promise<ImageParseResult & { transcript: string }> {
  const prepared = await preprocessImageForOcr(input.file);
  const rawText = await recognizeReceiptText(prepared, input.onProgress);
  input.onProgress?.(100);

  if (!rawText) {
    return {
      transcript: "",
      transactions: [],
      warnings: ["مفيش نص واضح في الصورة. جرّب صورة أوضح أو أقرب للكاميرا."],
    };
  }

  const parsed = parseReceiptOcrText(rawText, input.categories);

  if (parsed.transactions.length === 0) {
    parsed.warnings.push(`النص المقروء: ${rawText.slice(0, 280)}`);
  }

  return {
    transcript: rawText,
    transactions: parsed.transactions,
    warnings: parsed.warnings,
  };
}
