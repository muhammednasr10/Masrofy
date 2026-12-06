"use client";

import type { Dispatch, SetStateAction } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  adminSetProfileAddon,
  adminUpsertSubscriptionAddon,
} from "@/lib/subscriptions/addons-api";

export function useAdminAddons(
  addons: SubscriptionAddon[],
  setAddons: Dispatch<SetStateAction<SubscriptionAddon[]>>,
  setActingId: (id: string | null) => void,
  setError: (error: string | null) => void,
  setMessage: (message: string | null) => void,
) {
  async function saveAddon(input: {
    featureKey: string;
    price: number;
    requiresPurchase: boolean;
    isActive: boolean;
  }) {
    setActingId(`addon:${input.featureKey}`);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { addon, error } = await adminUpsertSubscriptionAddon(supabase, input);

    if (error || !addon) {
      setError(error ?? "failed");
      setActingId(null);
      return false;
    }

    setAddons((current) =>
      current.map((row) => (row.feature_key === addon.feature_key ? addon : row)),
    );
    setMessage("addon-saved");
    setActingId(null);
    return true;
  }

  async function setProfileAddon(input: {
    userId: string;
    featureKey: string;
    unlocked: boolean;
  }) {
    setActingId(`profile-addon:${input.userId}:${input.featureKey}`);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { error } = await adminSetProfileAddon(supabase, input);

    if (error) {
      setError(error);
      setActingId(null);
      return false;
    }

    setMessage("profile-addon-saved");
    setActingId(null);
    return true;
  }

  return { saveAddon, setProfileAddon, addons };
}
