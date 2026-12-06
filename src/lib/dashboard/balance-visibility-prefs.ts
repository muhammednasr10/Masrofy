export const BALANCES_VISIBLE_KEY = "masrofy:dashboard-balances-visible";
export const BALANCES_REQUIRE_PASSWORD_KEY =
  "masrofy:dashboard-balances-require-password";
export const BALANCE_PRIVACY_CHANGED_EVENT = "masrofy:balance-privacy-changed";

function canUseStorage() {
  return typeof window !== "undefined" && typeof window.localStorage !== "undefined";
}

export function loadBalancesVisible(): boolean {
  if (!canUseStorage()) {
    return false;
  }

  return window.localStorage.getItem(BALANCES_VISIBLE_KEY) === "true";
}

export function saveBalancesVisible(visible: boolean) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(BALANCES_VISIBLE_KEY, String(visible));
}

export function loadRequirePasswordForBalances(): boolean {
  if (!canUseStorage()) {
    return false;
  }

  return window.localStorage.getItem(BALANCES_REQUIRE_PASSWORD_KEY) === "true";
}

export function saveRequirePasswordForBalances(requirePassword: boolean) {
  if (!canUseStorage()) {
    return;
  }

  window.localStorage.setItem(BALANCES_REQUIRE_PASSWORD_KEY, String(requirePassword));

  if (requirePassword) {
    saveBalancesVisible(false);
  }

  window.dispatchEvent(new Event(BALANCE_PRIVACY_CHANGED_EVENT));
}
