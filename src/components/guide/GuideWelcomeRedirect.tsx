"use client";

import { useEffect, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { loadGuideProfileFlags } from "@/lib/guide/profile";
import { SUBSCRIPTION_BLOCKED_PATH } from "@/lib/subscriptions/access";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/lib/router/navigation";

/**
 * First login only: send users who have not dismissed the guide welcome to /guide.
 * Existing users get guide_welcome_seen=true via migration 046.
 * Never interrupts the subscription wall.
 */
export default function GuideWelcomeRedirect() {
  const router = useRouter();
  const location = useLocation();
  const [checked, setChecked] = useState(false);
  const redirectingRef = useRef(false);

  useEffect(() => {
    if (checked || redirectingRef.current) {
      return;
    }

    const path = location.pathname;
    if (path === "/guide" || path === SUBSCRIPTION_BLOCKED_PATH) {
      setChecked(true);
      return;
    }

    let cancelled = false;
    const supabase = createClient();

    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled || !user) {
        setChecked(true);
        return;
      }

      try {
        const flags = await loadGuideProfileFlags(supabase, user.id);
        if (cancelled) {
          return;
        }

        if (!flags.guide_welcome_seen) {
          redirectingRef.current = true;
          router.replace("/guide?welcome=1");
        }
      } catch {
        // Fail open — do not trap the user.
      } finally {
        if (!cancelled) {
          setChecked(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [checked, location.pathname, router]);

  return null;
}
