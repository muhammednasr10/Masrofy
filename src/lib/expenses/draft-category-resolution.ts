import { normalizeSearchText } from "@/lib/categories/search";

export type CategoryMatchHint = {
  id: string;
  name: string;
};

export type DraftCategorySource = {
  id: string;
  categoryId: string;
  categoryName?: string | null;
  excluded?: boolean;
};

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

/**
 * Match an extracted category name to the user's catalog.
 * Accepts exact equality after Arabic spacing/spelling normalization only.
 * Does not merge on weak substring similarity.
 */
export function matchExtractedCategoryName(
  categoryName: string | null | undefined,
  categories: CategoryMatchHint[],
): string | null {
  const query = normalizeCategoryLabel(categoryName ?? "");
  if (!query || categories.length === 0) {
    return null;
  }

  const exact = categories.find((category) => normalizeCategoryLabel(category.name) === query);
  return exact?.id ?? null;
}

export function resolveDraftCategoryIds<T extends DraftCategorySource>(
  drafts: T[],
  categories: CategoryMatchHint[],
): T[] {
  return drafts.map((draft) => {
    if (draft.excluded || draft.categoryId) {
      return draft;
    }

    const matchedId = matchExtractedCategoryName(draft.categoryName, categories);
    if (!matchedId) {
      return draft;
    }

    return { ...draft, categoryId: matchedId };
  });
}

/** Unique unresolved extracted names (one consent prompt per distinct name). */
export function collectUnresolvedCategoryNames(
  drafts: DraftCategorySource[],
): string[] {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const draft of drafts) {
    if (draft.excluded || draft.categoryId) {
      continue;
    }

    const raw = (draft.categoryName ?? "").trim();
    if (!raw) {
      continue;
    }

    const key = normalizeCategoryLabel(raw);
    if (!key || seen.has(key)) {
      continue;
    }

    seen.add(key);
    names.push(raw);
  }

  return names;
}

export type CategoryConsentDecision =
  | { action: "create"; categoryId: string }
  | { action: "link"; categoryId: string }
  | { action: "exclude" };

function draftMatchesUnresolvedName(draft: DraftCategorySource, unresolvedName: string) {
  if (draft.excluded || draft.categoryId) {
    return false;
  }

  const raw = (draft.categoryName ?? "").trim();
  if (!raw) {
    return false;
  }

  return normalizeCategoryLabel(raw) === normalizeCategoryLabel(unresolvedName);
}

/** Apply one consent decision to every draft that shares the unresolved name. */
export function applyCategoryConsentDecision<T extends DraftCategorySource>(
  drafts: T[],
  unresolvedName: string,
  decision: CategoryConsentDecision,
): T[] {
  return drafts.map((draft) => {
    if (!draftMatchesUnresolvedName(draft, unresolvedName)) {
      return draft;
    }

    if (decision.action === "exclude") {
      return { ...draft, excluded: true };
    }

    return {
      ...draft,
      categoryId: decision.categoryId,
      excluded: false,
    };
  });
}

export function activeDrafts<T extends { excluded?: boolean }>(drafts: T[]): T[] {
  return drafts.filter((draft) => !draft.excluded);
}
