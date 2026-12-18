import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const HARD_BLOCK_KEY = "masrofy_custody_hard_block_v1";

export function readCustodyHardBlock() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(HARD_BLOCK_KEY) === "1";
}

export function writeCustodyHardBlock(enabled: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(HARD_BLOCK_KEY, enabled ? "1" : "0");
}
