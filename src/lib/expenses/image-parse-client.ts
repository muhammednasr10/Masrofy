import { parseExpenseImageLocally } from "@/lib/expenses/image-ocr-local";
import { getBrowserAccessToken } from "@/lib/supabase/access-token";
import type {
  ImageCategoryHint,
  ImageParseResult,
  ParsedImageTransaction,
} from "@/lib/expenses/image-parse-types";

export type ImageParseSource = "openai" | "local";

export type ClientImageParseResult = ImageParseResult & {
  transcript: string;
  source: ImageParseSource;
};

function asTransactions(value: unknown): ParsedImageTransaction[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.filter((row): row is ParsedImageTransaction => Boolean(row) && typeof row === "object");
}

async function parseExpenseImageViaApi(input: {
  file: File | Blob;
  categories: ImageCategoryHint[];
}): Promise<ClientImageParseResult | null> {
  const form = new FormData();
  const file =
    input.file instanceof File
      ? input.file
      : new File([input.file], "receipt.jpg", { type: input.file.type || "image/jpeg" });

  form.append("image", file);
  form.append("categories", JSON.stringify(input.categories));

  const token = await getBrowserAccessToken();
  if (!token) {
    return null;
  }

  let response: Response;
  try {
    response = await fetch("/api/expenses/parse-image", {
      method: "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form,
    });
  } catch {
    return null;
  }

  // No key / auth / billing / temporary outage → fall back to free local OCR.
  if (
    response.status === 401 ||
    response.status === 503 ||
    response.status === 402 ||
    response.status === 429
  ) {
    return null;
  }

  const payload = (await response.json().catch(() => null)) as
    | (ImageParseResult & { error?: string })
    | null;

  if (!response.ok) {
    // Hard validation errors should surface; model/server failures fall back.
    if (response.status === 400 || response.status === 413) {
      throw new Error(payload?.error || "expenses.errImageInvalid");
    }
    return null;
  }

  const transactions = asTransactions(payload?.transactions);
  if (transactions.length === 0) {
    return null;
  }

  return {
    transcript: "",
    transactions,
    warnings: Array.isArray(payload?.warnings) ? payload.warnings : [],
    source: "openai",
  };
}

/**
 * Prefer OpenAI vision when the server key/credits work; otherwise free on-device OCR.
 */
export async function parseExpenseImage(input: {
  file: File | Blob;
  categories: ImageCategoryHint[];
  onProgress?: (percent: number) => void;
}): Promise<ClientImageParseResult> {
  input.onProgress?.(8);

  const remote = await parseExpenseImageViaApi({
    file: input.file,
    categories: input.categories,
  });

  if (remote) {
    input.onProgress?.(100);
    return {
      ...remote,
      warnings: [
        ...remote.warnings,
        "التحليل تم بالذكاء الاصطناعي. راجع المبالغ قبل الحفظ.",
      ],
    };
  }

  input.onProgress?.(12);
  const local = await parseExpenseImageLocally(input);

  return {
    ...local,
    source: "local",
    warnings: [
      ...local.warnings,
      "استخدمنا التحليل المحلي المجاني (ممكن يحتاج تعديل يدوي).",
    ],
  };
}
