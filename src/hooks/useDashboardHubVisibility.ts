"use client";

import { useMemo, useState } from "react";
import {
  partitionHubCards,
  readHubShowMorePreference,
  shouldAutoExpandSecondaryHub,
  writeHubShowMorePreference,
} from "@/lib/dashboard/hub-visibility";

export function useDashboardHubVisibility<T extends { href: string }>(
  cards: T[],
  transactionCount: number,
) {
  const autoExpand = shouldAutoExpandSecondaryHub(transactionCount);
  const [showMore, setShowMore] = useState(() => autoExpand || readHubShowMorePreference());
  const { primaryCards, secondaryCards } = useMemo(() => partitionHubCards(cards), [cards]);
  const visibleCards = showMore ? [...primaryCards, ...secondaryCards] : primaryCards;

  function toggleShowMore() {
    const next = !showMore;
    setShowMore(next);
    writeHubShowMorePreference(next);
  }

  return {
    showMore,
    primaryCards,
    secondaryCards,
    visibleCards,
    toggleShowMore,
  };
}
