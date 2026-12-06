"use client";

import { useEffect, useState } from "react";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  loadSubscriptionAddonPacks,
  loadSubscriptionAddons,
} from "@/lib/subscriptions/addons-api";
import { createClient } from "@/lib/supabase/client";

export function useSubscriptionAddonCatalog(options?: { activePacksOnly?: boolean }) {
  const activePacksOnly = options?.activePacksOnly ?? false;
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);
  const [packs, setPacks] = useState<SubscriptionAddonPack[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    const supabase = createClient();
    void Promise.all([
      loadSubscriptionAddons(supabase),
      loadSubscriptionAddonPacks(supabase),
    ]).then(([addonsResult, packsResult]) => {
      if (cancelled) {
        return;
      }
      setAddons(addonsResult.addons);
      setPacks(
        activePacksOnly
          ? packsResult.packs.filter((pack) => pack.is_active)
          : packsResult.packs,
      );
      setLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activePacksOnly]);

  return { loading, addons, packs };
}
