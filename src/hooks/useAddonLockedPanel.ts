"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import { packsForFeature, type SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  loadMyPendingUnlockRequests,
  loadSubscriptionAddonPacks,
  requestAddonUnlock,
  startAddonTrial,
} from "@/lib/subscriptions/addons-api";
import { useRouter } from "@/lib/router/navigation";
import { createClient } from "@/lib/supabase/client";

export function useAddonLockedPanel(addon: SubscriptionAddon) {
  const t = useTranslations();
  const router = useRouter();
  const { hasUsedTrial, setTrials } = useAddonAccess();
  const [currency, setCurrency] = useState("EGP");
  const [packs, setPacks] = useState<SubscriptionAddonPack[]>([]);
  const [pendingFeature, setPendingFeature] = useState(false);
  const [pendingPackKeys, setPendingPackKeys] = useState<Set<string>>(() => new Set());
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const relatedPacks = useMemo(
    () => packsForFeature(packs, addon.feature_key),
    [addon.feature_key, packs],
  );

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      const [profileResult, packsResult, requestsResult] = await Promise.all([
        user
          ? supabase.from("profiles").select("currency").eq("id", user.id).maybeSingle()
          : Promise.resolve({ data: null as { currency?: string } | null }),
        loadSubscriptionAddonPacks(supabase),
        user
          ? loadMyPendingUnlockRequests(supabase, user.id)
          : Promise.resolve({ requests: [], error: null }),
      ]);

      if (cancelled) {
        return;
      }

      if (profileResult.data?.currency) {
        setCurrency(profileResult.data.currency);
      }
      setPacks(packsResult.packs.filter((pack) => pack.is_active));

      const pendingFeatureKeys = new Set(
        requestsResult.requests
          .map((row) => row.feature_key)
          .filter((key): key is string => Boolean(key)),
      );
      const pendingPacks = new Set(
        requestsResult.requests
          .map((row) => row.pack_key)
          .filter((key): key is string => Boolean(key)),
      );
      setPendingFeature(pendingFeatureKeys.has(addon.feature_key));
      setPendingPackKeys(pendingPacks);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, [addon.feature_key]);

  async function submitRequest(input: {
    featureKey?: string;
    packKey?: string;
    note?: string | null;
  }) {
    const key = input.packKey ? `pack:${input.packKey}` : `feature:${input.featureKey}`;
    setBusyKey(key);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { request, error: requestError } = await requestAddonUnlock(supabase, {
      featureKey: input.featureKey ?? null,
      packKey: input.packKey ?? null,
      note: input.note ?? null,
    });

    setBusyKey(null);

    if (requestError || !request) {
      setError(requestError ?? t("subscription.addonRequestFailed"));
      return;
    }

    setMessage(t("subscription.addonRequestSent"));
    if (input.featureKey) {
      setPendingFeature(true);
    }
    if (input.packKey) {
      setPendingPackKeys((current) => new Set(current).add(input.packKey!));
    }
  }

  async function startTrial() {
    setBusyKey("trial");
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { trial, error: trialError } = await startAddonTrial(supabase, addon.feature_key);
    setBusyKey(null);

    if (trialError || !trial) {
      setError(trialError ?? t("subscription.addonTrialFailed"));
      return;
    }

    setTrials([trial]);
    setMessage(t("subscription.addonTrialStarted"));
    window.setTimeout(() => {
      router.refresh();
      window.location.reload();
    }, 600);
  }

  return {
    currency,
    relatedPacks,
    pendingFeature,
    pendingPackKeys,
    busyKey,
    message,
    error,
    hasUsedTrial,
    submitRequest,
    startTrial,
  };
}
