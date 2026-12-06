"use client";

import { useEffect, useState } from "react";
import {
  loadWalletsView,
  saveWalletsView,
  type WalletsView,
} from "@/lib/wallets/view-prefs";

export function useWalletsView() {
  const [view, setView] = useState<WalletsView>("cards");

  useEffect(() => {
    setView(loadWalletsView());
  }, []);

  function changeView(next: WalletsView) {
    setView(next);
    saveWalletsView(next);
  }

  return { view, changeView };
}
