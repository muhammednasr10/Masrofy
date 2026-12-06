import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildSubscriptionPricing,
  DEFAULT_ANNUAL_DISCOUNT_PERCENT,
  DEFAULT_CURRENCY,
  DEFAULT_MONTHLY_PRICE,
  DEFAULT_SUBSCRIPTION_PRICING,
  type ResolvedSubscriptionPricing,
} from "@/lib/subscriptions/pricing";

type AppSettingsRow = {
  monthly_subscription_price: number | string;
  currency: string;
  annual_discount_percent?: number | string | null;
};

function pricingFromRow(row: AppSettingsRow | null | undefined): ResolvedSubscriptionPricing {
  return buildSubscriptionPricing(
    Number(row?.monthly_subscription_price ?? DEFAULT_MONTHLY_PRICE),
    row?.currency ?? DEFAULT_CURRENCY,
    Number(row?.annual_discount_percent ?? DEFAULT_ANNUAL_DISCOUNT_PERCENT),
  );
}

export async function loadSubscriptionPricing(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("app_settings")
    .select("monthly_subscription_price, currency, annual_discount_percent")
    .eq("id", 1)
    .maybeSingle();

  if (error) {
    // Fallback if column missing before migration 052.
    const legacy = await supabase
      .from("app_settings")
      .select("monthly_subscription_price, currency")
      .eq("id", 1)
      .maybeSingle();

    if (!legacy.error) {
      return {
        pricing: pricingFromRow(legacy.data as AppSettingsRow | null),
        error: null as string | null,
      };
    }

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
  input: {
    monthlyPrice: number;
    currency?: string;
    annualDiscountPercent?: number;
  },
) {
  const { data, error } = await supabase.rpc("admin_update_subscription_pricing", {
    p_monthly_price: input.monthlyPrice,
    p_currency: input.currency ?? DEFAULT_CURRENCY,
    p_annual_discount_percent:
      input.annualDiscountPercent ?? DEFAULT_ANNUAL_DISCOUNT_PERCENT,
  });

  if (error) {
    return { pricing: null as ResolvedSubscriptionPricing | null, error: error.message };
  }

  return {
    pricing: pricingFromRow(data as AppSettingsRow),
    error: null as string | null,
  };
}
