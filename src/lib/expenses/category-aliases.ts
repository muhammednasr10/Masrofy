import { normalizeCategoryLabel } from "@/lib/expenses/normalize-category-label";

export type CategoryAliasHint = {
  id: string;
  name: string;
};

type CategoryAliasGroup = {
  names: string[];
  aliases: string[];
};

type FoldedAliasGroup = {
  names: Set<string>;
  vocabulary: Set<string>;
};

/** Everyday Egyptian words that should still map onto the user's catalog names. */
const CATEGORY_ALIAS_GROUPS: CategoryAliasGroup[] = [
  {
    names: ["طعام", "اكل", "مأكولات", "وجبات", "مطاعم"],
    aliases: [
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
    aliases: ["اوبر", "كريم", "تاكسي", "تكاسي", "مترو", "اتوبيس", "ميكروباص", "توكتوك"],
  },
  {
    names: ["بنزين", "وقود", "سيارة"],
    aliases: ["سولار", "بنزينه", "بنزينة"],
  },
  {
    names: ["فواتير", "خدمات"],
    aliases: ["كهربا", "كهرباء", "مياه", "غاز", "نت", "انترنت", "تليفون"],
  },
  {
    names: ["راتب", "مرتب"],
    aliases: ["قبض"],
  },
  {
    names: ["تسوق", "مشتريات"],
    aliases: ["سوبرماركت", "هايبر", "بقالة", "كارفور", "ماركت"],
  },
  {
    names: ["ملابس", "لبس"],
    aliases: ["هدوم", "جزمة", "حذاء"],
  },
  {
    names: ["صحة", "علاج"],
    aliases: ["دكتور", "صيدلية", "دوا", "دواء", "مستشفى", "عيادة"],
  },
  {
    names: ["ترفيه", "خروجات"],
    aliases: ["سينما", "خروجة", "ملاهي"],
  },
];

export function foldCategoryLabel(value: string) {
  return normalizeCategoryLabel(value).replace(/^ال/, "");
}

function uniqueFolded(values: string[]) {
  return [...new Set(values.map(foldCategoryLabel).filter(Boolean))];
}

function foldAliasGroup(group: CategoryAliasGroup): FoldedAliasGroup {
  const names = uniqueFolded(group.names);
  return {
    names: new Set(names),
    vocabulary: new Set([...names, ...uniqueFolded(group.aliases)]),
  };
}

const FOLDED_ALIAS_GROUPS = CATEGORY_ALIAS_GROUPS.map(foldAliasGroup);

function splitCategoryTokens(value: string) {
  return foldCategoryLabel(value)
    .split(/[^\p{L}\p{N}]+/u)
    .map((token) => token.replace(/^ال/, ""))
    .filter(Boolean);
}

function labelBelongsToGroup(label: string, group: FoldedAliasGroup, allowTokens: boolean) {
  const folded = foldCategoryLabel(label);
  if (folded && group.vocabulary.has(folded)) {
    return true;
  }

  return allowTokens && splitCategoryTokens(label).some((token) => group.vocabulary.has(token));
}

export function categoryAliasNeedles(categoryName: string) {
  const needles = new Set<string>();
  const folded = foldCategoryLabel(categoryName);
  const original = normalizeCategoryLabel(categoryName);
  if (folded) {
    needles.add(folded);
  }
  if (original) {
    needles.add(original);
  }

  for (const group of FOLDED_ALIAS_GROUPS) {
    if (!labelBelongsToGroup(categoryName, group, true)) {
      continue;
    }

    for (const value of group.vocabulary) {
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

  if (splitCategoryTokens(query).includes(foldedNeedle)) {
    return true;
  }

  return foldedNeedle.includes(" ") && ` ${foldedQuery} `.includes(` ${foldedNeedle} `);
}

export function findCategoryNeedleIndex(query: string, needle: string) {
  if (!queryContainsCategoryNeedle(query, needle)) {
    return -1;
  }

  const foldedQuery = foldCategoryLabel(query);
  const foldedNeedle = foldCategoryLabel(needle);
  if (foldedQuery === foldedNeedle) {
    return 0;
  }

  const padded = ` ${foldedQuery} `;
  const needleAt = padded.indexOf(` ${foldedNeedle} `);
  if (needleAt >= 0) {
    return needleAt;
  }

  return foldedQuery.indexOf(foldedNeedle);
}

function groupsForQuery(query: string, allowTokens: boolean) {
  return FOLDED_ALIAS_GROUPS.filter((group) => labelBelongsToGroup(query, group, allowTokens));
}

function pickAliasedCategory<T extends CategoryAliasHint>(query: string, matches: T[]) {
  if (matches.length <= 1) {
    return matches[0] ?? null;
  }

  const named = matches.filter((category) => queryContainsCategoryNeedle(query, category.name));
  if (named.length === 1) {
    return named[0];
  }

  const groups = groupsForQuery(query, true);
  const canonical = matches.filter((category) =>
    groups.some((group) => group.names.has(foldCategoryLabel(category.name))),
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

  const groups = groupsForQuery(raw, false);
  if (groups.length === 0) {
    return null;
  }

  const matches = categories.filter((category) =>
    groups.some((group) => labelBelongsToGroup(category.name, group, true)),
  );

  return pickAliasedCategory(raw, matches);
}

export function matchAliasedCatalogCategoryId(
  query: string | null | undefined,
  categories: CategoryAliasHint[],
) {
  return matchAliasedCatalogCategory(query, categories)?.id ?? null;
}
