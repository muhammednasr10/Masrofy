import { detectSpokenOrPrintedDate } from "@/lib/expenses/spoken-date";
import { findBestCategoryInText, matchCategoryId } from "@/lib/expenses/voice-parse-match";
import type {
  ParsedVoiceTransaction,
  VoiceCategoryHint,
  VoiceParseResult,
} from "@/lib/expenses/voice-parse-types";

export type { ParsedVoiceTransaction, VoiceCategoryHint, VoiceParseResult };
export { matchCategoryId };

function getOpenAiKey() {
  return process.env.OPENAI_API_KEY?.trim() || "";
}

export function hasOpenAiKey() {
  return Boolean(getOpenAiKey());
}

type LlmRow = {
  type?: string;
  amount?: number | string;
  categoryName?: string | null;
  note?: string | null;
  date?: string | null;
};

function normalizeLlmRows(raw: unknown): LlmRow[] {
  if (!raw || typeof raw !== "object") {
    return [];
  }

  const rows = Array.isArray(raw)
    ? raw
    : Array.isArray((raw as { transactions?: unknown }).transactions)
      ? ((raw as { transactions: unknown[] }).transactions ?? [])
      : [];

  return rows.filter((row): row is LlmRow => Boolean(row) && typeof row === "object");
}

function toParsedTransactions(rows: LlmRow[], hints: VoiceCategoryHint[]): ParsedVoiceTransaction[] {
  const parsed: ParsedVoiceTransaction[] = [];

  for (const row of rows) {
    const amount = typeof row.amount === "number" ? row.amount : Number(row.amount);
    if (!(amount > 0) || !Number.isFinite(amount)) {
      continue;
    }

    const type = row.type === "income" ? "income" : "expense";
    const categoryName = typeof row.categoryName === "string" ? row.categoryName.trim() : null;
    const note = typeof row.note === "string" ? row.note.trim() || null : null;
    const rawDate = typeof row.date === "string" ? row.date.trim() : "";
    const transactionDate =
      (/^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? rawDate : null) ??
      detectSpokenOrPrintedDate(`${rawDate} ${note ?? ""} ${categoryName ?? ""}`);
    const matchedId =
      matchCategoryId(categoryName, hints) ??
      matchCategoryId(note, hints) ??
      findBestCategoryInText(`${categoryName ?? ""} ${note ?? ""}`.trim(), hints)?.id ??
      null;
    const matchedName = matchedId ? hints.find((hint) => hint.id === matchedId)?.name ?? categoryName : categoryName;

    parsed.push({
      type,
      amount: Math.round(amount * 100) / 100,
      categoryId: matchedId,
      categoryName: matchedName,
      note,
      transactionDate,
    });
  }

  return parsed;
}

export async function transcribeAudioWithWhisper(file: File | Blob, filename: string) {
  const apiKey = getOpenAiKey();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY غير مضبوط على السيرفر.");
  }

  const form = new FormData();
  form.append("file", file, filename);
  form.append("model", "whisper-1");
  form.append("language", "ar");

  const response = await fetch("https://api.openai.com/v1/audio/transcriptions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}` },
    body: form,
  });

  const payload = (await response.json().catch(() => null)) as { text?: string; error?: { message?: string } } | null;

  if (!response.ok) {
    const detail = payload?.error?.message?.trim();
    throw new Error(
      detail
        ? `تفريغ الصوت فشل: ${detail}`
        : `تفريغ الصوت فشل (رمز ${response.status}). تأكد من OPENAI_API_KEY والرصيد.`,
    );
  }

  const text = payload?.text?.trim() ?? "";
  if (!text) {
    throw new Error("مفيش كلام واضح في التسجيل.");
  }

  return text;
}

export async function extractTransactionsFromTranscript(
  transcript: string,
  hints: VoiceCategoryHint[],
): Promise<ParsedVoiceTransaction[]> {
  const apiKey = getOpenAiKey();
  if (!apiKey) {
    throw new Error("OPENAI_API_KEY غير مضبوط على السيرفر.");
  }

  const categoryList = hints
    .slice(0, 120)
    .map((category) => `- ${category.name}`)
    .join("\n");

  const response = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        {
          role: "system",
          content:
            "Extract Egyptian Arabic money transactions from the user transcript. " +
            'Return JSON: {"transactions":[{"type":"expense"|"income","amount":number,"categoryName":string|null,"note":string|null,"date":"YYYY-MM-DD"|null}]}. ' +
            "Understand colloquial Egyptian speech and spoken numbers such as مية وعشرين = 120, خمسين = 50, ألفين = 2000. " +
            "Use categoryName from the provided catalog when possible, including everyday aliases like أكل/فطار for طعام and أوبر/تاكسي for مواصلات. " +
            "For loans (سلفة / رد السلفة), put the person/party name in note. " +
            "If the user says النهارده/اليوم use today's date; if امبارح/أمس use yesterday. " +
            "Never invent amounts. Amounts are in Egyptian pounds. Ignore greetings. If nothing financial, return {\"transactions\":[]}.",
        },
        {
          role: "user",
          content: `Today: ${new Date().toISOString().slice(0, 10)}\nCatalog:\n${categoryList || "(empty)"}\n\nTranscript:\n${transcript}`,
        },
      ],
    }),
  });

  const payload = (await response.json().catch(() => null)) as
    | {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string };
      }
    | null;

  if (!response.ok) {
    const detail = payload?.error?.message?.trim();
    throw new Error(
      detail
        ? `تحليل النص فشل: ${detail}`
        : `تحليل النص فشل (رمز ${response.status}). تأكد من OPENAI_API_KEY والرصيد.`,
    );
  }

  const content = payload?.choices?.[0]?.message?.content?.trim() ?? "{}";
  let parsedJson: unknown = {};

  try {
    parsedJson = JSON.parse(content);
  } catch {
    throw new Error("رد التحليل مش JSON صالح.");
  }

  return toParsedTransactions(normalizeLlmRows(parsedJson), hints);
}

export async function parseVoiceExpenseAudio(input: {
  audio: File | Blob;
  filename: string;
  categories: VoiceCategoryHint[];
}): Promise<VoiceParseResult> {
  const transcript = await transcribeAudioWithWhisper(input.audio, input.filename);
  const transactions = await extractTransactionsFromTranscript(transcript, input.categories);
  return { transcript, transactions };
}
