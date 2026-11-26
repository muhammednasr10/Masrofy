"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "@/lib/router/navigation";
import { createClient } from "@/lib/supabase/client";
import { loadAdminProfiles } from "@/lib/admin/subscriptions";
import { loadPendingCategorySuggestions } from "@/lib/admin/suggestions";
import { useAdminPricing } from "@/hooks/useAdminPricing";
import { useAdminSubscribers } from "@/hooks/useAdminSubscribers";
import { useAdminSuggestions } from "@/hooks/useAdminSuggestions";
import { loadSubscriptionPricing } from "@/lib/subscriptions/pricing-api";
import { DEFAULT_SUBSCRIPTION_PRICING } from "@/lib/subscriptions/pricing";
import type { CategorySuggestion, DefaultCategory, Profile } from "@/lib/types/database";

export type AdminProgramTab = "subscribers" | "defaults" | "pricing";

export function useAdminProgramPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<AdminProgramTab>("subscribers");
  const [loading, setLoading] = useState(true);
  const [forbidden, setForbidden] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [suggestions, setSuggestions] = useState<CategorySuggestion[]>([]);
  const [catalog, setCatalog] = useState<DefaultCategory[]>([]);
  const [profiles, setProfiles] = useState<Profile[]>([]);
  const [pricing, setPricing] = useState(DEFAULT_SUBSCRIPTION_PRICING);

  const load = useCallback(async () => {
    const supabase = createClient();
    const { data: isAdmin } = await supabase.rpc("is_admin");

    if (!isAdmin) {
      setForbidden(true);
      setLoading(false);
      return;
    }

    const [suggestionRows, { data: catalogRows }, accountsResult, pricingResult] =
      await Promise.all([
        loadPendingCategorySuggestions(supabase),
        supabase.from("default_categories").select("*").eq("is_active", true).order("sort_order"),
        loadAdminProfiles(supabase),
        loadSubscriptionPricing(supabase),
      ]);

    if (accountsResult.error) {
      setError(accountsResult.error);
    }

    setSuggestions(suggestionRows);
    setCatalog((catalogRows ?? []) as DefaultCategory[]);
    setProfiles(accountsResult.profiles);
    setPricing(pricingResult.pricing);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!loading && forbidden) {
      router.replace("/dashboard");
    }
  }, [forbidden, loading, router]);

  const subscribers = useAdminSubscribers(
    profiles,
    setProfiles,
    setActingId,
    setError,
    setMessage,
  );
  const suggestionActions = useAdminSuggestions(load, setActingId, setError, setMessage);
  const pricingActions = useAdminPricing(pricing, setPricing, setActingId, setError, setMessage);

  return {
    activeTab,
    setActiveTab,
    loading,
    forbidden,
    actingId,
    error,
    message,
    suggestions,
    catalog,
    profiles: subscribers.profiles,
    subscriberQuery: subscribers.subscriberQuery,
    setSubscriberQuery: subscribers.setSubscriberQuery,
    pricing,
    clearFeedback: () => {
      setError(null);
      setMessage(null);
    },
    review: suggestionActions.review,
    reviewMany: suggestionActions.reviewMany,
    saveEdits: suggestionActions.saveEdits,
    saveSubscriber: subscribers.saveSubscriber,
    deleteSubscriber: subscribers.deleteSubscriber,
    savePricing: pricingActions.savePricing,
  };
}
