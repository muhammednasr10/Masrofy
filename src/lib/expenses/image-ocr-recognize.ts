import { normalizeReceiptText } from "@/lib/expenses/image-receipt-text";

function scoreOcrText(text: string) {
  const normalized = normalizeReceiptText(text);
  if (!normalized) {
    return 0;
  }

  const lines = normalized.split(/\n+/).filter((line) => line.trim().length >= 2);
  const amountMatches = normalized.match(/\d+[.,]?\d*/g)?.length ?? 0;
  const currencyHits = (
    normalized.match(/(ج\.?\s*م|جنيه|egp|\btotal\b|إجمالي|اجمالي|مجموع)/gi) ?? []
  ).length;
  const letterHits = (normalized.match(/[\u0600-\u06FFa-zA-Z]/g) ?? []).length;

  return lines.length * 2 + amountMatches * 3 + currencyHits * 8 + Math.min(letterHits, 80);
}

/**
 * Dual-pass Tesseract (AUTO + SINGLE_BLOCK); keep the more receipt-like text.
 */
export async function recognizeReceiptText(
  prepared: Blob,
  onProgress?: (percent: number) => void,
): Promise<string> {
  const { createWorker, PSM } = await import("tesseract.js");

  const worker = await createWorker("ara+eng", 1, {
    logger: (message) => {
      if (typeof message.progress !== "number") {
        return;
      }

      // Loading langs ~0-25, recognize passes share ~25-99.
      const status = message.status || "";
      const base = status === "recognizing text" ? 25 : 0;
      const span = status === "recognizing text" ? 74 : 25;
      onProgress?.(Math.min(99, Math.round(base + message.progress * span)));
    },
  });

  try {
    await worker.setParameters({
      tessedit_pageseg_mode: PSM.AUTO,
      preserve_interword_spaces: "1",
    });
    const autoPass = await worker.recognize(prepared);
    const autoText = normalizeReceiptText(autoPass.data.text || "");

    await worker.setParameters({
      tessedit_pageseg_mode: PSM.SINGLE_BLOCK,
      preserve_interword_spaces: "1",
    });
    const blockPass = await worker.recognize(prepared);
    const blockText = normalizeReceiptText(blockPass.data.text || "");

    return scoreOcrText(blockText) > scoreOcrText(autoText) ? blockText : autoText;
  } finally {
    await worker.terminate();
  }
}
