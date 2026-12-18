import { matchAliasedCatalogCategory } from "@/lib/expenses/category-aliases";
import { recallCategoryMapping } from "@/lib/expenses/category-memory";
import { recallMerchantCategoryId } from "@/lib/expenses/merchant-memory";
import { normalizeCategoryLabel } from "@/lib/expenses/normalize-category-label";

export { normalizeCategoryLabel };

export type CategoryMatchHint = {
  id: string;
  name: string;
};

export type DraftCategorySource = {
  id: string;
  categoryId: string;
  categoryName?: string | null;
  note?: string | null;
  excluded?: boolean;
};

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

/** Exact catalog match first, then remembered corrections, then everyday aliases. */
export function matchCatalogCategoryName(
  categoryName: string | null | undefined,
  categories: CategoryMatchHint[],
): string | null {
  const exact = matchExtractedCategoryName(categoryName, categories);
  if (exact) {
    return exact;
  }

  const rememberedId = recallCategoryMapping(categoryName);
  if (rememberedId && categories.some((category) => category.id === rememberedId)) {
    return rememberedId;
  }

  return matchAliasedCatalogCategory(categoryName, categories)?.id ?? null;
}

export function resolveDraftCategoryIds<T extends DraftCategorySource>(
  drafts: T[],
  categories: CategoryMatchHint[],
): T[] {
  return drafts.map((draft) => {
    if (draft.excluded || draft.categoryId) {
      return draft;
    }

    const merchantId = recallMerchantCategoryId(draft.note);
    const matchedId =
      (merchantId && categories.some((category) => category.id === merchantId)
        ? merchantId
        : null) ?? matchCatalogCategoryName(draft.categoryName, categories);
    if (!matchedId) {
      return draft;
    }

    const matched = categories.find((category) => category.id === matchedId);
    return {
      ...draft,
      categoryId: matchedId,
      categoryName: matched?.name ?? draft.categoryName,
    };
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
