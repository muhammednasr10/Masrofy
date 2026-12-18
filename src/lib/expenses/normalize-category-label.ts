import { normalizeSearchText } from "@/lib/categories/search";

/** Collapse Arabic spelling variants and spacing for strong matching only. */
export function normalizeCategoryLabel(value: string) {
  return normalizeSearchText(value)
    .replace(/[\u064B-\u0652]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/\s+/g, " ")
    .trim();
}
