import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildSubscriptionPricing,
  DEFAULT_CURRENCY,
  DEFAULT_MONTHLY_PRICE,
  DEFAULT_SUBSCRIPTION_PRICING,
  type ResolvedSubscriptionPricing,
} from "@/lib/subscriptions/pricing";

type AppSettingsRow = {
  monthly_subscription_price: number | string;
  currency: string;
};

function pricingFromRow(row: AppSettingsRow | null | undefined): ResolvedSubscriptionPricing {
  return buildSubscriptionPricing(
    Number(row?.monthly_subscription_price ?? DEFAULT_MONTHLY_PRICE),
    row?.currency ?? DEFAULT_CURRENCY,
  );
}

export async function loadSubscriptionPricing(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("app_settings")
    .select("monthly_subscription_price, currency")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    return {
      pricing: DEFAULT_SUBSCRIPTION_PRICING,
      error: error.message,
    };
  }

  return {
    pricing: pricingFromRow(data as AppSettingsRow | null),
    error: null as string | null,
  };
}

export async function adminUpdateSubscriptionPricing(
  supabase: SupabaseClient,
  input: { monthlyPrice: number; currency?: string },
) {
  const { data, error } = await supabase.rpc("admin_update_subscription_pricing", {
    p_monthly_price: input.monthlyPrice,
    p_currency: input.currency ?? DEFAULT_CURRENCY,
  });

  if (error) {
    return { pricing: null as ResolvedSubscriptionPricing | null, error: error.message };
  }

  return {
    pricing: pricingFromRow(data as AppSettingsRow),
    error: null as string | null,
  };
}
