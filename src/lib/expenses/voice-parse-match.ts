import {
  matchCatalogCategoryName,
  matchExtractedCategoryName,
} from "@/lib/expenses/draft-category-resolution";
import {
  categoryAliasNeedles,
  findCategoryNeedleIndex,
  foldCategoryLabel,
  matchAliasedCatalogCategory,
  queryContainsCategoryNeedle,
} from "@/lib/expenses/category-aliases";
import { buildCategorySearchIndex, searchCategoryItems } from "@/lib/categories/search";
import type { VoiceCategoryHint } from "@/lib/expenses/voice-parse-types";
import type { Category } from "@/lib/types/database";

export type MatchedCategory = {
  id: string;
  name: string;
};

function asMatch(category: { id: string; name: string }): MatchedCategory {
  return { id: category.id, name: category.name };
}

function asSearchCategory(hint: VoiceCategoryHint): Category {
  return {
    id: hint.id,
    user_id: "",
    name: hint.name,
    icon: "📦",
    color: "#64748b",
    parent_category_id: hint.parent_category_id ?? null,
    flow: hint.flow === "income" ? "income" : "expense",
    special_key: hint.special_key ?? null,
    sort_order: 0,
    created_at: "",
  };
}

/** Strong catalog match for an extracted category label (image / LLM / consent). */
export function matchCategoryId(categoryName: string | null | undefined, hints: VoiceCategoryHint[]) {
  return matchCatalogCategoryName(categoryName, hints);
}

function pickNamedCategoryInText(query: string, hints: VoiceCategoryHint[]) {
  const contained = hints
    .map((hint) => ({
      hint,
      index: findCategoryNeedleIndex(query, hint.name),
      length: foldCategoryLabel(hint.name).length,
    }))
    .filter((entry) => entry.index >= 0 && entry.length > 0)
    .sort((left, right) => left.index - right.index || right.length - left.length);

  return contained[0] ? asMatch(contained[0].hint) : null;
}

function pickAliasedCategoryInText(query: string, hints: VoiceCategoryHint[]) {
  const aliasHits = hints
    .map((hint) => {
      const indexes = categoryAliasNeedles(hint.name)
        .filter((needle) => needle.length >= 2)
        .map((needle) => findCategoryNeedleIndex(query, needle))
        .filter((index) => index >= 0);

      return {
        hint,
        index: indexes.length > 0 ? Math.min(...indexes) : -1,
      };
    })
    .filter((entry) => entry.index >= 0)
    .sort((left, right) => left.index - right.index);

  if (aliasHits.length === 0) {
    return null;
  }

  const earliest = aliasHits[0].index;
  const tied = aliasHits.filter((entry) => entry.index === earliest).map((entry) => entry.hint);
  if (tied.length === 1) {
    return asMatch(tied[0]);
  }

  const named = tied.filter((hint) => queryContainsCategoryNeedle(query, hint.name));
  if (named.length === 1) {
    return asMatch(named[0]);
  }

  const aliased = matchAliasedCatalogCategory(query, tied);
  return aliased ? asMatch(aliased) : asMatch(tied[0]);
}

function pickSearchedCategory(query: string, hints: VoiceCategoryHint[]) {
  if (query.split(/\s+/).length > 3) {
    return null;
  }

  const categories = hints.map(asSearchCategory);
  const hits = searchCategoryItems(query, buildCategorySearchIndex(categories));
  if (!hits[0] || !foldCategoryLabel(hits[0].category.name).startsWith(foldCategoryLabel(query))) {
    return null;
  }

  return asMatch(hits[0].category);
}

/** Find a category mentioned inside free-form speech text. */
export function findBestCategoryInText(text: string, hints: VoiceCategoryHint[]) {
  const query = text.trim();
  if (!query || hints.length === 0) {
    return null;
  }

  const strongId = matchExtractedCategoryName(query, hints);
  if (strongId) {
    const matched = hints.find((hint) => hint.id === strongId);
    return matched ? asMatch(matched) : null;
  }

  return (
    pickNamedCategoryInText(query, hints) ??
    pickAliasedCategoryInText(query, hints) ??
    pickSearchedCategory(query, hints)
  );
}

/** Resolve an extracted label/note onto the user's catalog, including aliases. */
export function resolveParsedCategory(
  categoryName: string | null | undefined,
  note: string | null | undefined,
  hints: VoiceCategoryHint[],
) {
  const label = categoryName?.trim() || null;
  const details = note?.trim() || null;
  const matchedId =
    matchCategoryId(label, hints) ??
    matchCategoryId(details, hints) ??
    findBestCategoryInText(`${label ?? ""} ${details ?? ""}`.trim(), hints)?.id ??
    null;

  return {
    categoryId: matchedId,
    categoryName: matchedId ? hints.find((hint) => hint.id === matchedId)?.name ?? label : label,
  };
}
