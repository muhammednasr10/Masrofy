"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { isSubscriptionActive } from "@/lib/subscriptions/access";
import type { Profile } from "@/lib/types/database";

type SubscriptionAccessState =
  | { loading: true }
  | { loading: false; allowed: true }
  | { loading: false; allowed: false; profile: Pick<
      Profile,
      | "subscription_status"
      | "subscription_ends_on"
      | "subscription_note"
      | "is_admin"
    > | null };

export function useSubscriptionAccess(): SubscriptionAccessState {
  const [state, setState] = useState<SubscriptionAccessState>({ loading: true });

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    void (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (cancelled) {
        return;
      }

      if (!user) {
        setState({ loading: false, allowed: true });
        return;
      }

      const { data: profile, error } = await supabase
        .from("profiles")
        .select("is_admin, subscription_status, subscription_ends_on, subscription_note")
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled) {
        return;
      }

      const typed = profile as Pick<
        Profile,
        "is_admin" | "subscription_status" | "subscription_ends_on" | "subscription_note"
      > | null;

      // Before migration / incomplete profile: do not lock the user out.
      if (error || !typed || typed.subscription_status == null) {
        setState({ loading: false, allowed: true });
        return;
      }

      if (isSubscriptionActive(typed)) {
        setState({ loading: false, allowed: true });
        return;
      }

      setState({ loading: false, allowed: false, profile: typed });
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
