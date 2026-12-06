import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_SUBSCRIPTION_ADDON_SEED,
  type ProfileAddon,
  type SubscriptionAddon,
} from "@/lib/subscriptions/addons";

export async function loadSubscriptionAddons(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("subscription_addons")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return {
      addons: [] as SubscriptionAddon[],
      error: error.message,
    };
  }

  const addons = (data ?? []) as SubscriptionAddon[];

  if (addons.length > 0) {
    return { addons, error: null as string | null };
  }

  return seedSubscriptionAddons(supabase);
}

export async function seedSubscriptionAddons(supabase: SupabaseClient) {
  const { error: upsertError } = await supabase
    .from("subscription_addons")
    .upsert(DEFAULT_SUBSCRIPTION_ADDON_SEED, { onConflict: "feature_key" });

  if (upsertError) {
    return {
      addons: [] as SubscriptionAddon[],
      error: upsertError.message,
    };
  }

  const { data, error } = await supabase
    .from("subscription_addons")
    .select("*")
    .order("sort_order", { ascending: true });

  return {
    addons: (data ?? []) as SubscriptionAddon[],
    error: error?.message ?? null,
  };
}

export async function loadMyUnlockedAddons(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("profile_addons")
    .select("*")
    .eq("user_id", userId);

  return {
    unlocked: (data ?? []) as ProfileAddon[],
    error: error?.message ?? null,
  };
}

export async function loadProfileUnlockedAddons(supabase: SupabaseClient, userId: string) {
  return loadMyUnlockedAddons(supabase, userId);
}
