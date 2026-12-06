"use client";

import { useEffect, useMemo, useState } from "react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { AddonAccessInput } from "@/lib/guide/filter-by-addons";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  loadMyUnlockedAddons,
  loadSubscriptionAddons,
} from "@/lib/subscriptions/addons-api";
import { createClient } from "@/lib/supabase/client";

export function useAddonAccessState() {
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const [loading, setLoading] = useState(true);
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);
  const [unlockedKeys, setUnlockedKeys] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [addonsResult, unlockedResult] = await Promise.all([
        loadSubscriptionAddons(supabase),
        user
          ? loadMyUnlockedAddons(supabase, user.id)
          : Promise.resolve({ unlocked: [], error: null }),
      ]);

      if (cancelled) {
        return;
      }

      setAddons(addonsResult.addons);
      setUnlockedKeys(new Set(unlockedResult.unlocked.map((row) => row.feature_key)));
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const accessInput = useMemo<AddonAccessInput>(
    () => ({ addons, unlockedKeys, isAdmin }),
    [addons, unlockedKeys, isAdmin],
  );

  return {
    loading: loading || adminLoading,
    addons,
    unlockedKeys,
    isAdmin,
    accessInput,
  };
}
