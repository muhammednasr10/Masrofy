import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const MORE_STORAGE_KEY = "masrofy_hub_show_more_v1";

/** Secondary modules stay collapsed until the user expands them or builds a habit. */
export const SECONDARY_HUB_HREFS = new Set([
  "/investments",
  "/savings",
  "/debts",
  "/friends",
  "/reports",
]);

export const CORE_HUB_HREFS = new Set([
  "/plan",
  "/expenses",
  "/wallets",
  "/categories",
  "/account",
]);

export function shouldAutoExpandSecondaryHub(transactionCount: number) {
  return transactionCount >= 12;
}

export function partitionHubCards<T extends { href: string }>(cards: T[]) {
  const primaryCards = cards.filter((card) => CORE_HUB_HREFS.has(card.href));
  const secondaryCards = cards.filter((card) => SECONDARY_HUB_HREFS.has(card.href));
  return { primaryCards, secondaryCards };
}

export function readHubShowMorePreference() {
  if (!canUseLocalStorage()) {
    return false;
  }

  return readLocalStorageItem(MORE_STORAGE_KEY) === "1";
}

export function writeHubShowMorePreference(showMore: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }

  writeLocalStorageItem(MORE_STORAGE_KEY, showMore ? "1" : "0");
}
