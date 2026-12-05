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

export const TOTAL_HINT =
  /(الإجمالي|اجمالي|إجمالي|المجموع|مجموع|الصافي|صافي|المطلوب|المبلغ\s*المستحق|grand\s*total|total\s*due|amount\s*due|\btotal\b|\bsubtotal\b|ضريبة|vat|tax)/i;

export const CURRENCY_HINT = /(ج\.?\s*م\.?|جنيه|جنيهات|egp|\ble\b|ل\.?\s*ه\.?|ج\.م)/i;

export const SKIP_LINE =
  /(فاتورة\s*رقم|invoice\s*#|receipt\s*#|tel[:\s]|phone|هاتف|موبايل|cashier|كاشير|مرحبا|أهلا|شكرا|thank|visa|mastercard|www\.|https?:|الرقم\s*الضريبي|tax\s*id|order\s*no|رقم\s*(الطلب|الفاتورة|الهاتف))/i;

export const AMOUNT_TOKEN =
  /(\d{1,3}(?:[.,]\d{3})+[.,]\d{1,2}|\d{1,3}(?:[.,]\d{3})+|\d+[.,]\d{1,2}|\d{1,7})/g;

function normalizeDigits(text: string) {
  return text.replace(/[٠-٩]/g, (digit) => ARABIC_DIGIT_MAP[digit] ?? digit);
}

export function normalizeReceiptText(text: string) {
  return normalizeDigits(text)
    .replace(/\u200f|\u200e/g, "")
    .replace(/[|]/g, " ")
    .replace(/[^\S\n]+/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

export function stripCurrencyMarkers(label: string) {
  return label.replace(CURRENCY_HINT, "").replace(/\s+/g, " ").trim();
}

export function hasUsefulLabel(label: string) {
  const cleaned = stripCurrencyMarkers(label).replace(/[^\p{L}\p{N}\s]/gu, " ").trim();
  if (cleaned.length < 2) {
    return false;
  }

  return /[\p{L}]{2,}/u.test(cleaned);
}

export function shouldSkipReceiptLine(line: string) {
  return SKIP_LINE.test(line) && !TOTAL_HINT.test(line) && !CURRENCY_HINT.test(line);
}
