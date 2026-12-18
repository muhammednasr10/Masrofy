import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const STORAGE_KEY = "masrofy_dashboard_show_insights_v1";

export function readDashboardShowInsights() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(STORAGE_KEY) === "1";
}

export function writeDashboardShowInsights(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(STORAGE_KEY, show ? "1" : "0");
}

/** Extra dashboard strips stay hidden until the user expands them. */
export function shouldShowDashboardInsights(userExpanded: boolean) {
  return userExpanded;
}
