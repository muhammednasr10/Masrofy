import { formatLocalDate } from "@/lib/calendar/dates";

function shiftDays(base: Date, days: number) {
  return formatLocalDate(new Date(base.getFullYear(), base.getMonth(), base.getDate() + days));
}

function padDate(year: number, month: number, day: number) {
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return null;
  }

  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** Detect today/yesterday and common numeric dates in speech or OCR text. */
export function detectSpokenOrPrintedDate(text: string, now = new Date()) {
  const haystack = text.trim();
  if (!haystack) {
    return null;
  }

  if (/(امبارح|مبارح|أمس|امس|yesterday)/i.test(haystack)) {
    return shiftDays(now, -1);
  }

  if (/(النهارده|النهاردة|اليوم|today)/i.test(haystack)) {
    return formatLocalDate(now);
  }

  const iso = haystack.match(/\b(20\d{2})-(\d{2})-(\d{2})\b/);
  if (iso) {
    return padDate(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  }

  const ymd = haystack.match(/\b(20\d{2})[/.](\d{1,2})[/.](\d{1,2})\b/);
  if (ymd) {
    return padDate(Number(ymd[1]), Number(ymd[2]), Number(ymd[3]));
  }

  const dmy = haystack.match(/\b(\d{1,2})[/.](\d{1,2})[/.](20\d{2})\b/);
  if (dmy) {
    return padDate(Number(dmy[3]), Number(dmy[2]), Number(dmy[1]));
  }

  return null;
}
