import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const FILTERS_KEY = "masrofy_expenses_show_filters_v1";
const TOOLS_KEY = "masrofy_expenses_show_tools_v1";

export function readExpensesShowFilters() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(FILTERS_KEY) === "1";
}

export function writeExpensesShowFilters(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(FILTERS_KEY, show ? "1" : "0");
}

export function readExpensesShowTools() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(TOOLS_KEY) === "1";
}

export function writeExpensesShowTools(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(TOOLS_KEY, show ? "1" : "0");
}
