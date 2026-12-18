"use client";

import { useState } from "react";
import {
  canUseLocalStorage,
  readLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

type ContextualTipProps = {
  tipId: string;
  title: string;
  body: string;
  className?: string;
};

function storageKey(tipId: string) {
  return `masrofy_tip_dismissed_${tipId}_v1`;
}

export default function ContextualTip({ tipId, title, body, className = "" }: ContextualTipProps) {
  const [dismissed, setDismissed] = useState(() => {
    if (!canUseLocalStorage()) {
      return false;
    }
    return readLocalStorageItem(storageKey(tipId)) === "1";
  });

  if (dismissed) {
    return null;
  }

  return (
    <aside
      className={`rounded-2xl border border-emerald-100 bg-emerald-50/80 px-4 py-3 text-sm text-emerald-950 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-medium">{title}</p>
          <p className="mt-1 text-emerald-900/80">{body}</p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (canUseLocalStorage()) {
              writeLocalStorageItem(storageKey(tipId), "1");
            }
            setDismissed(true);
          }}
          className="shrink-0 rounded-full px-2 py-1 text-xs text-emerald-800 transition hover:bg-emerald-100"
        >
          ✕
        </button>
      </div>
    </aside>
  );
}
