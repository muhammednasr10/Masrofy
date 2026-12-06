import type { SupabaseClient } from "@supabase/supabase-js";
import { loadAdminProfiles } from "@/lib/admin/subscriptions";
import { loadPendingCategorySuggestions } from "@/lib/admin/suggestions";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { AddonUnlockReceiptAdminRow } from "@/lib/subscriptions/addon-receipts";
import type { AddonUnlockRequestAdminRow } from "@/lib/subscriptions/addon-requests";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import type { AddonUsageSummary } from "@/lib/subscriptions/addon-usage";
import {
  loadAdminUnlockRequests,
  loadAddonUsageSummaries,
  loadSubscriptionAddonPacks,
  loadSubscriptionAddons,
} from "@/lib/subscriptions/addons-api";
import { loadAdminUnlockReceipts } from "@/lib/subscriptions/addons-receipts-api";
import {
  DEFAULT_SUBSCRIPTION_PRICING,
  type ResolvedSubscriptionPricing,
} from "@/lib/subscriptions/pricing";
import { loadSubscriptionPricing } from "@/lib/subscriptions/pricing-api";
import { buildSupportContactDraft, type SupportContact } from "@/lib/support/contact";
import { loadSupportContactDraft } from "@/lib/support/contact-api";
import type { CategorySuggestion, DefaultCategory, Profile } from "@/lib/types/database";

export type AdminProgramPageData = {
  forbidden: boolean;
  error: string | null;
  suggestions: CategorySuggestion[];
  catalog: DefaultCategory[];
  profiles: Profile[];
  pricing: ResolvedSubscriptionPricing;
  supportContact: SupportContact;
  addons: SubscriptionAddon[];
  packs: SubscriptionAddonPack[];
  requests: AddonUnlockRequestAdminRow[];
  receipts: AddonUnlockReceiptAdminRow[];
  usageSummaries: AddonUsageSummary[];
};

export async function loadAdminProgramPageData(
  supabase: SupabaseClient,
): Promise<AdminProgramPageData> {
  const empty: AdminProgramPageData = {
    forbidden: false,
    error: null,
    suggestions: [],
    catalog: [],
    profiles: [],
    pricing: DEFAULT_SUBSCRIPTION_PRICING,
    supportContact: buildSupportContactDraft(null),
    addons: [],
    packs: [],
    requests: [],
    receipts: [],
    usageSummaries: [],
  };

  const { data: isAdmin } = await supabase.rpc("is_admin");

  if (!isAdmin) {
    return { ...empty, forbidden: true };
  }

  const [
    suggestionRows,
    { data: catalogRows },
    accountsResult,
    pricingResult,
    supportResult,
    addonsResult,
    packsResult,
    requestsResult,
    receiptsResult,
    usageResult,
  ] = await Promise.all([
    loadPendingCategorySuggestions(supabase),
    supabase.from("default_categories").select("*").eq("is_active", true).order("sort_order"),
    loadAdminProfiles(supabase),
    loadSubscriptionPricing(supabase),
    loadSupportContactDraft(supabase),
    loadSubscriptionAddons(supabase),
    loadSubscriptionAddonPacks(supabase),
    loadAdminUnlockRequests(supabase),
    loadAdminUnlockReceipts(supabase),
    loadAddonUsageSummaries(supabase),
  ]);

  const error =
    accountsResult.error ||
    addonsResult.error ||
    packsResult.error ||
    requestsResult.error ||
    receiptsResult.error ||
    null;

  return {
    forbidden: false,
    error,
    suggestions: suggestionRows,
    catalog: (catalogRows ?? []) as DefaultCategory[],
    profiles: accountsResult.profiles,
    pricing: pricingResult.pricing,
    supportContact: supportResult.contact,
    addons: addonsResult.addons,
    packs: packsResult.packs,
    requests: requestsResult.requests,
    receipts: receiptsResult.receipts,
    usageSummaries: usageResult.summaries,
  };
}
