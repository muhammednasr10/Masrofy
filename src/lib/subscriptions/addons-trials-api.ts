import type { SupabaseClient } from "@supabase/supabase-js";
import type { ProfileAddonTrial } from "@/lib/subscriptions/addon-trials";

export async function loadMyAddonTrials(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("profile_addon_trials")
    .select("*")
    .eq("user_id", userId);

  return {
    trials: (data ?? []) as ProfileAddonTrial[],
    error: error?.message ?? null,
  };
}

export async function startAddonTrial(supabase: SupabaseClient, featureKey: string) {
  const { data, error } = await supabase.rpc("start_addon_trial", {
    p_feature_key: featureKey,
  });

  return {
    trial: (data as ProfileAddonTrial | null) ?? null,
    error: error?.message ?? null,
  };
}
