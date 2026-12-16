import { normalizeCategoryLabel } from "@/lib/expenses/normalize-category-label";

export type CategoryAliasHint = {
  id: string;
  name: string;
};

type CategoryAliasGroup = {
  names: string[];
  aliases: string[];
};

/** Everyday Egyptian words that should still map onto the user's catalog names. */
const CATEGORY_ALIAS_GROUPS: CategoryAliasGroup[] = [
  {
    names: ["طعام", "اكل", "أكل", "مأكولات", "وجبات", "مطاعم"],
    aliases: [
      "اكل",
      "أكل",
      "فطار",
      "فطور",
      "غدا",
      "غداء",
      "عشا",
      "عشاء",
      "مطعم",
      "ساندوتش",
      "شاورما",
      "كشري",
      "فول",
      "طعمية",
      "بيتزا",
      "برجر",
      "فراخ",
      "لحمة",
      "سمك",
      "حلويات",
      "قهوة",
      "شاي",
      "كافيه",
      "طلبات",
      "دليفري",
    ],
  },
  {
    names: ["مواصلات", "انتقالات"],
    aliases: [
      "اوبر",
      "أوبر",
      "كريم",
      "تاكسي",
      "تكاسي",
      "مترو",
      "اتوبيس",
      "أتوبيس",
      "ميكروباص",
      "توكتوك",
      "مواصلات",
    ],
  },
  {
    names: ["بنزين", "وقود", "سيارة"],
    aliases: ["بنزين", "وقود", "سولار", "بنزينه", "بنزينة"],
  },
  {
    names: ["فواتير", "خدمات"],
    aliases: ["كهربا", "كهرباء", "مياه", "غاز", "نت", "انترنت", "إنترنت", "تليفون"],
  },
  {
    names: ["راتب", "مرتب"],
    aliases: ["مرتب", "راتب", "قبض"],
  },
  {
    names: ["تسوق", "مشتريات"],
    aliases: ["سوبرماركت", "هايبر", "بقاله", "بقالة", "كارفور", "ماركت", "مشتريات"],
  },
  {
    names: ["ملابس", "لبس"],
    aliases: ["هدوم", "لبس", "ملابس", "جزمة", "حذاء"],
  },
  {
    names: ["صحة", "علاج"],
    aliases: ["دكتور", "صيدليه", "صيدلية", "دوا", "دواء", "مستشفى", "عياده", "عيادة"],
  },
  {
    names: ["ترفيه", "خروجات"],
    aliases: ["سينما", "خروجه", "خروجة", "ملاهي"],
  },
];

export function foldCategoryLabel(value: string) {
  return normalizeCategoryLabel(value).replace(/^ال/, "");
}

function splitCategoryTokens(value: string) {
  return foldCategoryLabel(value)
    .split(/[^\p{L}\p{N}]+/u)
    .map((token) => token.replace(/^ال/, ""))
    .filter(Boolean);
}

function groupVocabulary(group: CategoryAliasGroup) {
  return [...group.names, ...group.aliases].map(foldCategoryLabel).filter(Boolean);
}

function groupCanonicalNames(group: CategoryAliasGroup) {
  return group.names.map(foldCategoryLabel).filter(Boolean);
}

export function categoryBelongsToAliasGroup(categoryName: string, group: CategoryAliasGroup) {
  const folded = foldCategoryLabel(categoryName);
  const vocabulary = new Set(groupVocabulary(group));
  if (folded && vocabulary.has(folded)) {
    return true;
  }

  return splitCategoryTokens(categoryName).some((token) => vocabulary.has(token));
}

function queryBelongsToAliasGroup(query: string, group: CategoryAliasGroup, allowTokens: boolean) {
  const folded = foldCategoryLabel(query);
  const vocabulary = new Set(groupVocabulary(group));
  if (folded && vocabulary.has(folded)) {
    return true;
  }

  if (!allowTokens) {
    return false;
  }

  return splitCategoryTokens(query).some((token) => vocabulary.has(token));
}

export function categoryAliasNeedles(categoryName: string) {
  const folded = foldCategoryLabel(categoryName);
  const needles = new Set<string>(folded ? [folded] : []);
  const original = normalizeCategoryLabel(categoryName);
  if (original) {
    needles.add(original);
  }

  for (const group of CATEGORY_ALIAS_GROUPS) {
    if (!categoryBelongsToAliasGroup(categoryName, group)) {
      continue;
    }

    for (const value of groupVocabulary(group)) {
      needles.add(value);
    }
  }

  return [...needles].sort((left, right) => right.length - left.length);
}

export function queryContainsCategoryNeedle(query: string, needle: string) {
  const foldedQuery = foldCategoryLabel(query);
  const foldedNeedle = foldCategoryLabel(needle);
  if (!foldedQuery || foldedNeedle.length < 2) {
    return false;
  }

  if (foldedQuery === foldedNeedle) {
    return true;
  }

  const tokens = splitCategoryTokens(query);
  if (tokens.includes(foldedNeedle)) {
    return true;
  }

  if (foldedNeedle.includes(" ")) {
    return ` ${foldedQuery} `.includes(` ${foldedNeedle} `);
  }

  return false;
}

function pickAliasedCategory<T extends CategoryAliasHint>(query: string, matches: T[]) {
  if (matches.length === 1) {
    return matches[0];
  }

  if (matches.length === 0) {
    return null;
  }

  const named = matches.filter((category) => queryContainsCategoryNeedle(query, category.name));
  if (named.length === 1) {
    return named[0];
  }

  const groups = CATEGORY_ALIAS_GROUPS.filter((group) => queryBelongsToAliasGroup(query, group, true));
  const canonical = matches.filter((category) =>
    groups.some((group) => groupCanonicalNames(group).includes(foldCategoryLabel(category.name))),
  );

  return canonical.length === 1 ? canonical[0] : null;
}

/** Map a spoken/printed label onto one catalog category via everyday aliases. */
export function matchAliasedCatalogCategory<T extends CategoryAliasHint>(
  query: string | null | undefined,
  categories: T[],
): T | null {
  const raw = (query ?? "").trim();
  if (!raw || categories.length === 0) {
    return null;
  }

  const foldedQuery = foldCategoryLabel(raw);
  const exact = categories.find((category) => foldCategoryLabel(category.name) === foldedQuery);
  if (exact) {
    return exact;
  }

  const groups = CATEGORY_ALIAS_GROUPS.filter((group) => queryBelongsToAliasGroup(raw, group, false));
  if (groups.length === 0) {
    return null;
  }

  const matches = categories.filter((category) =>
    groups.some((group) => categoryBelongsToAliasGroup(category.name, group)),
  );

  return pickAliasedCategory(raw, matches);
}

export function matchAliasedCatalogCategoryId(
  query: string | null | undefined,
  categories: CategoryAliasHint[],
) {
  return matchAliasedCatalogCategory(query, categories)?.id ?? null;
}
