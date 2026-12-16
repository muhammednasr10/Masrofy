import {
  matchCatalogCategoryName,
  matchExtractedCategoryName,
} from "@/lib/expenses/draft-category-resolution";
import {
  categoryAliasNeedles,
  foldCategoryLabel,
  matchAliasedCatalogCategory,
  queryContainsCategoryNeedle,
} from "@/lib/expenses/category-aliases";
import { buildCategorySearchIndex, searchCategoryItems } from "@/lib/categories/search";
import type { VoiceCategoryHint } from "@/lib/expenses/voice-parse-types";
import type { Category } from "@/lib/types/database";

function asCategory(hint: VoiceCategoryHint): Category {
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

function asMatch(category: { id: string; name: string }) {
  return { id: category.id, name: category.name };
}

function firstNeedleIndex(query: string, needle: string) {
  const foldedQuery = foldCategoryLabel(query);
  const foldedNeedle = foldCategoryLabel(needle);
  if (!foldedNeedle) {
    return -1;
  }

  const direct = foldedQuery.indexOf(foldedNeedle);
  if (direct >= 0) {
    return direct;
  }

  return -1;
}

/** Strong catalog match for an extracted category label (image / LLM / consent). */
export function matchCategoryId(categoryName: string | null | undefined, hints: VoiceCategoryHint[]) {
  return matchCatalogCategoryName(categoryName, hints);
}

function pickNamedCategoryInText(query: string, categories: Category[]) {
  const contained = categories
    .map((category) => ({
      category,
      index: firstNeedleIndex(query, category.name),
      length: foldCategoryLabel(category.name).length,
    }))
    .filter((entry) => entry.index >= 0 && entry.length > 0)
    .sort((a, b) => a.index - b.index || b.length - a.length);

  return contained[0] ? asMatch(contained[0].category) : null;
}

function pickAliasedCategoryInText(query: string, categories: Category[]) {
  const aliasHits = categories
    .map((category) => {
      const indexes = categoryAliasNeedles(category.name)
        .filter((needle) => needle.length >= 2 && queryContainsCategoryNeedle(query, needle))
        .map((needle) => firstNeedleIndex(query, needle))
        .filter((index) => index >= 0);
      return {
        category,
        index: indexes.length > 0 ? Math.min(...indexes) : -1,
      };
    })
    .filter((entry) => entry.index >= 0)
    .sort((a, b) => a.index - b.index);

  if (aliasHits.length === 0) {
    return null;
  }

  const earliest = aliasHits[0].index;
  const tied = aliasHits.filter((entry) => entry.index === earliest).map((entry) => entry.category);
  if (tied.length === 1) {
    return asMatch(tied[0]);
  }

  const named = tied.filter((category) => queryContainsCategoryNeedle(query, category.name));
  if (named.length === 1) {
    return asMatch(named[0]);
  }

  const aliased = matchAliasedCatalogCategory(query, tied);
  return aliased ? asMatch(aliased) : asMatch(tied[0]);
}

/** Find a category mentioned inside free-form speech text. */
export function findBestCategoryInText(text: string, hints: VoiceCategoryHint[]) {
  const query = text.trim();
  if (!query || hints.length === 0) {
    return null;
  }

  const categories = hints.map(asCategory);
  const strongId = matchExtractedCategoryName(query, hints);
  if (strongId) {
    const matched = categories.find((category) => category.id === strongId);
    return matched ? asMatch(matched) : null;
  }

  const named = pickNamedCategoryInText(query, categories);
  if (named) {
    return named;
  }

  const aliased = pickAliasedCategoryInText(query, categories);
  if (aliased) {
    return aliased;
  }

  if (query.split(/\s+/).length <= 3) {
    const index = buildCategorySearchIndex(categories);
    const hits = searchCategoryItems(query, index);
    if (hits[0] && foldCategoryLabel(hits[0].category.name).startsWith(foldCategoryLabel(query))) {
      return asMatch(hits[0].category);
    }
  }

  return null;
}
