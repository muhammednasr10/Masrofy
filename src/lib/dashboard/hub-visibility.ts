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

export function readHubShowMorePreference() {
  if (typeof window === "undefined") {
    return false;
  }

  return window.localStorage.getItem(MORE_STORAGE_KEY) === "1";
}

export function writeHubShowMorePreference(showMore: boolean) {
  if (typeof window === "undefined") {
    return;
  }

  window.localStorage.setItem(MORE_STORAGE_KEY, showMore ? "1" : "0");
}
