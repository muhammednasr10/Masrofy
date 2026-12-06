"use client";

import { useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { touchLastSeen } from "@/lib/profile/last-seen";

export function useLastSeenHeartbeat(enabled = true) {
  useEffect(() => {
    if (!enabled) {
      return;
    }

    let cancelled = false;
    const supabase = createClient();

    async function run() {
      if (cancelled || document.visibilityState === "hidden") {
        return;
      }

      await touchLastSeen(supabase);
    }

    void run();

    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void run();
      }
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("focus", onVisible);

    const intervalId = window.setInterval(() => {
      void run();
    }, 5 * 60 * 1000);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("focus", onVisible);
      window.clearInterval(intervalId);
    };
  }, [enabled]);
}
