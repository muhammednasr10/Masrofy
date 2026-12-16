import { detectSpokenOrPrintedDate } from "@/lib/expenses/spoken-date";
import { replaceSpokenArabicNumbers } from "@/lib/expenses/voice-number-words";
import { findBestCategoryInText } from "@/lib/expenses/voice-parse-match";
import type {
  ParsedVoiceTransaction,
  VoiceCategoryHint,
} from "@/lib/expenses/voice-parse-types";

const ARABIC_DIGIT_MAP: Record<string, string> = {
  "٠": "0",
  "١": "1",
  "٢": "2",
  "٣": "3",
  "٤": "4",
  "٥": "5",
  "٦": "6",
  "٧": "7",
  "٨": "8",
  "٩": "9",
};

const INCOME_WORDS = [
  "دخل",
  "مرتب",
  "راتب",
  "استلمت",
  "قبضت",
  "حولولي",
  "تحويل وارد",
  "ايراد",
  "إيراد",
  "income",
  "salary",
];

const EXPENSE_WORDS = [
  "اشتريت",
  "دفعت",
  "صرفت",
  "صرف",
  "علي",
  "على",
  "بـ",
  "بمبلغ",
  "مصروف",
  "فاتورة",
  "ركبت",
  "expense",
];

const NOISE_WORDS = [
  "جنيه",
  "جنيهات",
  "جني",
  "ج.م",
  "جم",
  "مصري",
  "دفعت",
  "اشتريت",
  "صرفت",
  "صرف",
  "ركبت",
  "بمبلغ",
  "مبلغ",
  "سعر",
  "بقيمة",
  "حوالي",
  "تقريبا",
  "تقريبًا",
  "النهاردة",
  "النهارده",
  "اليوم",
  "امبارح",
  "كده",

  "علشان",
  "من",
  "في",
  "او",
  "أو",
  "ال",
  "و",
];

const AMOUNT_PATTERN =
  "(?:بـ\\s*|ب\\s*|بمبلغ\\s*|مبلغ\\s*|قيمة\\s*)?(\\d+(?:[.,]\\d{1,2})?)\\s*(?:جنيهات|جنيه|جني|ج\\.?\\s*م\\.?|جم|ج|egp)?";

function createAmountRegex() {
  return new RegExp(AMOUNT_PATTERN, "gi");
}

type AmountMatch = {
  amount: number;
  index: number;
  length: number;
};

function normalizeDigits(text: string) {
  return text.replace(/[٠-٩]/g, (digit) => ARABIC_DIGIT_MAP[digit] ?? digit);
}

function normalizeTranscript(text: string) {
  return replaceSpokenArabicNumbers(
    normalizeDigits(text)
      .replace(/[ـ]/g, "")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function includesAny(text: string, words: string[]) {
  const haystack = text.toLowerCase();
  return words.some((word) => haystack.includes(word.toLowerCase()));
}

function detectType(text: string): "expense" | "income" {
  const hasIncome = includesAny(text, INCOME_WORDS);
  const hasExpense = includesAny(text, EXPENSE_WORDS);

  if (hasIncome && !hasExpense) {
    return "income";
  }

  return "expense";
}

function findAmountMatches(text: string): AmountMatch[] {
  const matches: AmountMatch[] = [];

  for (const match of text.matchAll(createAmountRegex())) {
    const raw = match[1]?.replace(",", ".") ?? "";
    const amount = Number(raw);
    if (!(amount > 0) || !Number.isFinite(amount)) {
      continue;
    }

    matches.push({
      amount: Math.round(amount * 100) / 100,
      index: match.index ?? 0,
      length: match[0]?.length ?? 0,
    });
  }

  return matches;
}

function cleanNote(text: string, categoryName: string | null) {
  let note = text;

  if (categoryName) {
    note = note.replace(new RegExp(categoryName, "gi"), " ");
  }

  for (const word of [...INCOME_WORDS, ...EXPENSE_WORDS, ...NOISE_WORDS]) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    note = note.replace(new RegExp(`(^|\\s)${escaped}(?=\\s|$)`, "gi"), " ");
  }

  note = note.replace(/\s+/g, " ").trim();
  return note || null;
}

function parseSegment(
  segment: string,
  amount: number,
  hints: VoiceCategoryHint[],
): ParsedVoiceTransaction | null {
  const text = normalizeTranscript(segment);
  if (!text) {
    return null;
  }

  // Remove the amount phrase so category matching focuses on words.
  const withoutAmount = text
    .replace(createAmountRegex(), " ")
    .replace(/\s+/g, " ")
    .trim();

  const category = findBestCategoryInText(withoutAmount || text, hints);
  const type = detectType(text);
  const hint = category ? hints.find((item) => item.id === category.id) : null;
  const flowType =
    hint?.flow === "income" || hint?.flow === "expense" ? hint.flow : type;

  return {
    type: flowType,
    amount,
    categoryId: category?.id ?? null,
    categoryName: category?.name ?? null,
    note: cleanNote(withoutAmount, category?.name ?? null),
    transactionDate: detectSpokenOrPrintedDate(text),
  };
}

function splitAroundAmounts(transcript: string) {
  const normalized = normalizeTranscript(transcript);
  if (!normalized) {
    return [] as Array<{ segment: string; amount: number }>;
  }

  const amounts = findAmountMatches(normalized);
  if (amounts.length === 0) {
    return [];
  }

  return amounts.map((amount, index) => {
    const start = index === 0 ? 0 : amounts[index - 1].index + amounts[index - 1].length;
    const end = index === amounts.length - 1 ? normalized.length : amounts[index + 1].index;
    return {
      amount: amount.amount,
      segment: normalized.slice(start, end).trim(),
    };
  });
}

export function parseTranscriptLocally(
  transcript: string,
  hints: VoiceCategoryHint[],
): ParsedVoiceTransaction[] {
  const segments = splitAroundAmounts(transcript);
  const parsed: ParsedVoiceTransaction[] = [];

  for (const item of segments) {
    const row = parseSegment(item.segment, item.amount, hints);
    if (row) {
      parsed.push(row);
    }
  }

  return parsed;
}
