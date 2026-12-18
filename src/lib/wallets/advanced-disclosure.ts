import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const STORAGE_KEY = "masrofy_wallets_show_advanced_v1";

export function readWalletsShowAdvanced() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(STORAGE_KEY) === "1";
}

export function writeWalletsShowAdvanced(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(STORAGE_KEY, show ? "1" : "0");
}

/** Custody / transfers / reconciliation stay collapsed until expanded or deep-linked. */
export function shouldShowWalletsAdvanced(userExpanded: boolean, forceOpen = false) {
  return forceOpen || userExpanded;
}
