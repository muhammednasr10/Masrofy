export type WalletsView = "cards" | "list";

const VIEW_STORAGE_KEY = "masrofy:wallets-view";

export function loadWalletsView(): WalletsView {
  if (typeof window === "undefined") {
    return "cards";
  }

  return window.localStorage.getItem(VIEW_STORAGE_KEY) === "list" ? "list" : "cards";
}

export function saveWalletsView(view: WalletsView) {
  window.localStorage.setItem(VIEW_STORAGE_KEY, view);
}
