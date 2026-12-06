"use client";

import type { Dispatch, SetStateAction } from "react";
import { createClient } from "@/lib/supabase/client";
import { adminUpdateSubscriptionPricing } from "@/lib/subscriptions/pricing-api";
import type { ResolvedSubscriptionPricing } from "@/lib/subscriptions/pricing";

export function useAdminPricing(
  pricing: ResolvedSubscriptionPricing,
  setPricing: Dispatch<SetStateAction<ResolvedSubscriptionPricing>>,
  setActingId: (id: string | null) => void,
  setError: (error: string | null) => void,
  setMessage: (message: string | null) => void,
) {
  async function savePricing(input: {
    monthlyPrice: number;
    annualDiscountPercent: number;
  }) {
    setActingId("pricing");
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { pricing: nextPricing, error: updateError } = await adminUpdateSubscriptionPricing(
      supabase,
      {
        monthlyPrice: input.monthlyPrice,
        currency: pricing.currency,
        annualDiscountPercent: input.annualDiscountPercent,
      },
    );

    if (updateError || !nextPricing) {
      setError(updateError ?? "failed");
      setActingId(null);
      return false;
    }

    setPricing(nextPricing);
    setMessage("pricing-saved");
    setActingId(null);
    return true;
  }

  return { savePricing };
}
