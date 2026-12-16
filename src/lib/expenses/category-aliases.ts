import { normalizeCategoryLabel } from "@/lib/expenses/draft-category-resolution";

/** Everyday Egyptian words that should still map onto the user's catalog names. */
const CATEGORY_ALIAS_GROUPS: Array<{ names: string[]; aliases: string[] }> = [
  {
    names: ["طعام", "اكل", "أكل", "مأكولات"],
    aliases: ["اكل", "أكل", "فطار", "فطور", "غدا", "غداء", "عشا", "عشاء", "مطعم", "ساندوتش", "شاورما"],
  },
  {
    names: ["مواصلات", "انتقالات"],
    aliases: ["اوبر", "أوبر", "كريم", "تاكسي", "تكاسي", "مترو", "اتوبيس", "أتوبيس", "ميكروباص", "توكتوك"],
  },
  {
    names: ["بنزين", "وقود", "سيارة"],
    aliases: ["بنزين", "وقود", "سولار", "بنزينه"],
  },
  {
    names: ["فواتير", "خدمات"],
    aliases: ["كهربا", "كهرباء", "مياه", "غاز", "نت", "انترنت", "إنترنت", "فاتورة"],
  },
  {
    names: ["راتب", "مرتب"],
    aliases: ["مرتب", "راتب", "قبض"],
  },
];

export function categoryAliasNeedles(categoryName: string) {
  const normalizedName = normalizeCategoryLabel(categoryName);
  const needles = new Set<string>(normalizedName ? [normalizedName] : []);

  for (const group of CATEGORY_ALIAS_GROUPS) {
    const groupNames = group.names.map((name) => normalizeCategoryLabel(name));
    const groupAliases = group.aliases.map((alias) => normalizeCategoryLabel(alias));
    const belongs =
      groupNames.includes(normalizedName) || groupAliases.includes(normalizedName);

    if (!belongs) {
      continue;
    }

    for (const value of [...groupNames, ...groupAliases]) {
      if (value) {
        needles.add(value);
      }
    }
  }

  return [...needles].sort((left, right) => right.length - left.length);
}
