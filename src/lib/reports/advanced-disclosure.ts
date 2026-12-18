import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const STORAGE_KEY = "masrofy_reports_show_advanced_v1";

/** Primary report sections always visible. */
export const REPORTS_PRIMARY_SECTION_IDS = [
  "cash-flow",
  "categories",
  "wallets-activity",
  "plan",
] as const;

/** Deeper analytics stay collapsed until expanded. */
export const REPORTS_ADVANCED_SECTION_IDS = [
  "trend",
  "year",
  "wealth",
  "investments",
  "reconciliation",
] as const;

export function readReportsShowAdvanced() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(STORAGE_KEY) === "1";
}

export function writeReportsShowAdvanced(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(STORAGE_KEY, show ? "1" : "0");
}

export function shouldShowReportsAdvanced(userExpanded: boolean) {
  return userExpanded;
}
