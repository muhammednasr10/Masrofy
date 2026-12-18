import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const STORAGE_KEY = "masrofy_plan_show_advanced_v1";

export type PlanTab = "accounts" | "month" | "horizon";

export const CORE_PLAN_TAB: PlanTab = "month";
export const ADVANCED_PLAN_TABS: PlanTab[] = ["horizon", "accounts"];

export function readPlanShowAdvanced() {
  if (!canUseLocalStorage()) {
    return false;
  }
  return readLocalStorageItem(STORAGE_KEY) === "1";
}

export function writePlanShowAdvanced(show: boolean) {
  if (!canUseLocalStorage()) {
    return;
  }
  writeLocalStorageItem(STORAGE_KEY, show ? "1" : "0");
}

/** Advanced tabs stay hidden until the user has a month plan or expands them. */
export function shouldShowAdvancedPlanTabs(hasPlan: boolean, userExpanded: boolean) {
  return hasPlan || userExpanded;
}
