"use client";

import { useEffect, useMemo, useState } from "react";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import type { AddonAccessInput } from "@/lib/guide/filter-by-addons";
import { activeTrialFeatureKeys, type ProfileAddonTrial } from "@/lib/subscriptions/addon-trials";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  loadMyAddonTrials,
  loadMyUnlockedAddons,
  loadSubscriptionAddons,
} from "@/lib/subscriptions/addons-api";
import { createClient } from "@/lib/supabase/client";

export function useAddonAccessState() {
  const { isAdmin, loading: adminLoading } = useIsAdmin();
  const [loading, setLoading] = useState(true);
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);
  const [unlockedKeys, setUnlockedKeys] = useState<Set<string>>(() => new Set());
  const [trials, setTrials] = useState<ProfileAddonTrial[]>([]);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [addonsResult, unlockedResult, trialsResult] = await Promise.all([
        loadSubscriptionAddons(supabase),
        user
          ? loadMyUnlockedAddons(supabase, user.id)
          : Promise.resolve({ unlocked: [], error: null }),
        user
          ? loadMyAddonTrials(supabase, user.id)
          : Promise.resolve({ trials: [], error: null }),
      ]);

      if (cancelled) {
        return;
      }

      setAddons(addonsResult.addons);
      setUnlockedKeys(new Set(unlockedResult.unlocked.map((row) => row.feature_key)));
      setTrials(trialsResult.trials);
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const trialKeys = useMemo(() => activeTrialFeatureKeys(trials), [trials]);

  const accessInput = useMemo<AddonAccessInput>(
    () => ({ addons, unlockedKeys, isAdmin, trialKeys }),
    [addons, unlockedKeys, isAdmin, trialKeys],
  );

  return {
    loading: loading || adminLoading,
    addons,
    unlockedKeys,
    trialKeys,
    trials,
    hasUsedTrial: trials.length > 0,
    isAdmin,
    accessInput,
    refreshTrials: setTrials,
  };
}
