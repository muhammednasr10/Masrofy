"use client";

import { useEffect, useState } from "react";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { AddonUnlockRequest } from "@/lib/subscriptions/addon-requests";
import type { ProfileAddonTrial } from "@/lib/subscriptions/addon-trials";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  loadMyAddonTrials,
  loadSubscriptionAddonPacks,
  loadSubscriptionAddons,
} from "@/lib/subscriptions/addons-api";
import { loadSubscriptionPricing } from "@/lib/subscriptions/pricing-api";
import { createClient } from "@/lib/supabase/client";

export function useAccountAddonRequests() {
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<AddonUnlockRequest[]>([]);
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);
  const [packs, setPacks] = useState<SubscriptionAddonPack[]>([]);
  const [trial, setTrial] = useState<ProfileAddonTrial | null>(null);
  const [currency, setCurrency] = useState("EGP");

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setLoading(false);
        return;
      }

      const [requestsResult, addonsResult, packsResult, trialsResult, pricingResult] =
        await Promise.all([
          supabase
            .from("addon_unlock_requests")
            .select("*")
            .eq("user_id", user.id)
            .order("created_at", { ascending: false }),
          loadSubscriptionAddons(supabase),
          loadSubscriptionAddonPacks(supabase),
          loadMyAddonTrials(supabase, user.id),
          loadSubscriptionPricing(supabase),
        ]);

      if (cancelled) {
        return;
      }

      setRequests((requestsResult.data ?? []) as AddonUnlockRequest[]);
      setAddons(addonsResult.addons);
      setPacks(packsResult.packs);
      setTrial(trialsResult.trials[0] ?? null);
      setCurrency(pricingResult.pricing.currency);
      setLoading(false);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  return { loading, requests, addons, packs, trial, currency };
}
