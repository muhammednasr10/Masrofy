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

export function matchCategoryId(categoryName: string | null | undefined, hints: VoiceCategoryHint[]) {
  const query = (categoryName ?? "").trim();
  if (!query || hints.length === 0) {
    return null;
  }

  const categories = hints.map(asCategory);
  const index = buildCategorySearchIndex(categories);
  const hits = searchCategoryItems(query, index);
  if (hits[0]) {
    return hits[0].id;
  }

  const normalized = normalizeSearchText(query);
  const exact = categories.find((category) => normalizeSearchText(category.name) === normalized);
  return exact?.id ?? null;
}

export function findBestCategoryInText(text: string, hints: VoiceCategoryHint[]) {
  const query = text.trim();
  if (!query || hints.length === 0) {
    return null;
  }

  const categories = hints.map(asCategory);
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

  return null;
}
