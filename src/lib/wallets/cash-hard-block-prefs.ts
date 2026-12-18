import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const HARD_BLOCK_KEY = "masrofy_cash_balance_hard_block_v1";

export function readCashBalanceHardBlock() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(HARD_BLOCK_KEY) === "1";
}

export function writeCashBalanceHardBlock(enabled: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(HARD_BLOCK_KEY, enabled ? "1" : "0");
}
