"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "@/lib/router/navigation";
import { createClient } from "@/lib/supabase/client";
import { loadAdminProgramPageData } from "@/lib/admin/program-page-load";
import { useAdminAddons } from "@/hooks/useAdminAddons";
import { useAdminPricing } from "@/hooks/useAdminPricing";
import { useAdminSubscribers } from "@/hooks/useAdminSubscribers";
import { useAdminSuggestions } from "@/hooks/useAdminSuggestions";
import { useAdminSupportContact } from "@/hooks/useAdminSupportContact";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { AddonUnlockReceiptAdminRow } from "@/lib/subscriptions/addon-receipts";
import type { AddonUnlockRequestAdminRow } from "@/lib/subscriptions/addon-requests";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import type { AddonUsageSummary } from "@/lib/subscriptions/addon-usage";
import { DEFAULT_SUBSCRIPTION_PRICING } from "@/lib/subscriptions/pricing";
import { buildSupportContactDraft, type SupportContact } from "@/lib/support/contact";
import type { CategorySuggestion, DefaultCategory, Profile } from "@/lib/types/database";

export type AdminProgramTab =
  | "subscribers"
  | "defaults"
  | "pricing"
  | "requests"
  | "support";

function isAdminProgramTab(value: string): value is AdminProgramTab {
  return (
    value === "subscribers" ||
    value === "defaults" ||
    value === "pricing" ||
    value === "requests" ||
    value === "support"
  );
}

export function useAdminProgramPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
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
  const [addons, setAddons] = useState<SubscriptionAddon[]>([]);
  const [packs, setPacks] = useState<SubscriptionAddonPack[]>([]);
  const [requests, setRequests] = useState<AddonUnlockRequestAdminRow[]>([]);
  const [receipts, setReceipts] = useState<AddonUnlockReceiptAdminRow[]>([]);
  const [usageSummaries, setUsageSummaries] = useState<AddonUsageSummary[]>([]);
  const [supportContact, setSupportContact] = useState<SupportContact>(() =>
    buildSupportContactDraft(null),
  );

  const load = useCallback(async () => {
    const data = await loadAdminProgramPageData(createClient());

    if (data.forbidden) {
      setForbidden(true);
      setLoading(false);
      return;
    }

    if (data.error) {
      setError(data.error);
    }

    setSuggestions(data.suggestions);
    setCatalog(data.catalog);
    setProfiles(data.profiles);
    setPricing(data.pricing);
    setSupportContact(data.supportContact);
    setAddons(data.addons);
    setPacks(data.packs);
    setRequests(data.requests);
    setReceipts(data.receipts);
    setUsageSummaries(data.usageSummaries);
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const tab = searchParams.get("tab");
    if (tab && isAdminProgramTab(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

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
  const supportActions = useAdminSupportContact(
    supportContact,
    setSupportContact,
    setActingId,
    setError,
    setMessage,
  );
  const addonActions = useAdminAddons(
    addons,
    setAddons,
    packs,
    setPacks,
    setRequests,
    setReceipts,
    setActingId,
    setError,
    setMessage,
  );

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
    addons,
    packs,
    requests,
    receipts,
    usageSummaries,
    supportContact,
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
    saveAddon: addonActions.saveAddon,
    savePack: addonActions.savePack,
    setProfileAddon: addonActions.setProfileAddon,
    resolveRequest: addonActions.resolveRequest,
    saveSupportContact: supportActions.saveSupportContact,
  };
}
