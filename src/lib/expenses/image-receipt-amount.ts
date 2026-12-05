import {
  AMOUNT_TOKEN,
  CURRENCY_HINT,
  TOTAL_HINT,
  hasUsefulLabel,
} from "@/lib/expenses/image-receipt-text";

export type ReceiptLineHit = {
  line: string;
  amount: number;
  label: string;
  isTotal: boolean;
  hasCurrency: boolean;
  score: number;
};

export function parseAmountToken(raw: string): number | null {
  const cleaned = raw.replace(/[^\d.,]/g, "");
  if (!cleaned) {
    return null;
  }

  // 1.234,56 (EU) vs 1,234.56 (US) vs 12,5
  let normalized = cleaned;
  if (cleaned.includes(",") && cleaned.includes(".")) {
    if (cleaned.lastIndexOf(",") > cleaned.lastIndexOf(".")) {
      normalized = cleaned.replace(/\./g, "").replace(",", ".");
    } else {
      normalized = cleaned.replace(/,/g, "");
    }
  } else if (cleaned.includes(",")) {
    const parts = cleaned.split(",");
    normalized =
      parts.length === 2 && parts[1].length <= 2
        ? `${parts[0]}.${parts[1]}`
        : cleaned.replace(/,/g, "");
  }

  const amount = Number(normalized);
  if (!(amount > 0) || !Number.isFinite(amount)) {
    return null;
  }

  return Math.round(amount * 100) / 100;
}

export function isNoiseAmount(amount: number, rawToken: string) {
  const digits = rawToken.replace(/\D/g, "");
  if (digits.length >= 8) {
    return true;
  }

  // Likely a year from the receipt header.
  if (amount >= 1900 && amount <= 2100 && !/[.,]/.test(rawToken)) {
    return true;
  }

  // Tiny OCR crumbs.
  if (amount > 0 && amount < 0.5) {
    return true;
  }

  return false;
}

export function scoreReceiptHit(input: {
  amount: number;
  label: string;
  isTotal: boolean;
  hasCurrency: boolean;
  raw: string;
}) {
  let score = 1;
  if (input.hasCurrency) score += 4;
  if (input.isTotal) score += 3;
  if (hasUsefulLabel(input.label)) score += 2;
  if (/[.,]\d{1,2}$/.test(input.raw)) score += 1;
  if (input.amount >= 1 && input.amount <= 200_000) score += 1;
  if (!hasUsefulLabel(input.label) && !input.hasCurrency && !input.isTotal) score -= 2;
  return score;
}

export function extractAmountFromLine(
  line: string,
): { amount: number; raw: string; label: string } | null {
  const matches = [...line.matchAll(AMOUNT_TOKEN)];
  if (matches.length === 0) {
    return null;
  }

  // Prefer the rightmost money-like token (common on receipts).
  for (let index = matches.length - 1; index >= 0; index -= 1) {
    const match = matches[index];
    const raw = match[1] ?? "";
    const amount = parseAmountToken(raw);
    if (amount == null || isNoiseAmount(amount, raw)) {
      continue;
    }

    const label = `${line.slice(0, match.index ?? 0)} ${line.slice((match.index ?? 0) + raw.length)}`
      .replace(/\s+/g, " ")
      .trim();

    return { amount, raw, label };
  }

  return null;
}

export function collectReceiptLineHits(lines: string[]): ReceiptLineHit[] {
  const hits: ReceiptLineHit[] = [];

  for (const line of lines) {
    const extracted = extractAmountFromLine(line);
    if (!extracted) {
      continue;
    }

    const isTotal = TOTAL_HINT.test(line);
    const hasCurrency = CURRENCY_HINT.test(line);
    hits.push({
      line,
      amount: extracted.amount,
      label: extracted.label,
      isTotal,
      hasCurrency,
      score: scoreReceiptHit({
        amount: extracted.amount,
        label: extracted.label,
        isTotal,
        hasCurrency,
        raw: extracted.raw,
      }),
    });
  }

  return hits;
}

export function pickBestReceiptHit(hits: ReceiptLineHit[]) {
  return hits.reduce((best, hit) => {
    if (hit.score !== best.score) {
      return hit.score > best.score ? hit : best;
    }
    return hit.amount > best.amount ? hit : best;
  });
}
