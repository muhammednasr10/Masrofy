import { matchExtractedCategoryName, normalizeCategoryLabel } from "@/lib/expenses/draft-category-resolution";
import { categoryAliasNeedles } from "@/lib/expenses/category-aliases";
import { buildCategorySearchIndex, normalizeSearchText, searchCategoryItems } from "@/lib/categories/search";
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

/** Strong catalog match for an extracted category label (image / LLM / consent). */
export function matchCategoryId(categoryName: string | null | undefined, hints: VoiceCategoryHint[]) {
  return matchExtractedCategoryName(categoryName, hints);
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
    return matched ? { id: matched.id, name: matched.name } : null;
  }

  const index = buildCategorySearchIndex(categories);
  const hits = searchCategoryItems(query, index);
  if (hits[0]) {
    const matched = categories.find((category) => category.id === hits[0].id);
    return matched ? { id: matched.id, name: matched.name } : null;
  }

  const normalizedQuery = normalizeSearchText(query);
  const contained = categories
    .map((category) => ({
      category,
      nameNormalized: normalizeSearchText(category.name),
    }))
    .filter((entry) => entry.nameNormalized.length > 0 && normalizedQuery.includes(entry.nameNormalized))
    .sort((a, b) => b.nameNormalized.length - a.nameNormalized.length);

  if (contained[0]) {
    return { id: contained[0].category.id, name: contained[0].category.name };
  }

  const queryLabel = normalizeCategoryLabel(query);
  const aliasHits = categories
    .flatMap((category) =>
      categoryAliasNeedles(category.name).map((needle) => ({ category, needle })),
    )
    .filter((entry) => entry.needle.length >= 2 && queryLabel.includes(entry.needle))
    .sort((left, right) => right.needle.length - left.needle.length);

  if (aliasHits[0]) {
    return { id: aliasHits[0].category.id, name: aliasHits[0].category.name };
  }

  return null;
}
