import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const PROTECTIONS_KEY = "masrofy_custody_show_protections_v1";

export function readCustodyShowProtections() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(PROTECTIONS_KEY) === "1";
}

export function writeCustodyShowProtections(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(PROTECTIONS_KEY, show ? "1" : "0");
}

export function shouldShowCustodyProtections(userExpanded: boolean, forceOpen = false) {
  return forceOpen || userExpanded;
}
