import type { SupabaseClient } from "@supabase/supabase-js";
import type { AddonUsageSummary, ProfileAddonUsage } from "@/lib/subscriptions/addon-usage";

export async function touchAddonUsage(supabase: SupabaseClient, featureKey: string) {
  const { error } = await supabase.rpc("touch_addon_usage", {
    p_feature_key: featureKey,
  });

  if (!error) {
    return { error: null as string | null };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { error: error.message };
  }

  const { data: existing } = await supabase
    .from("profile_addon_usage")
    .select("open_count")
    .eq("user_id", user.id)
    .eq("feature_key", featureKey)
    .maybeSingle();

  if (existing) {
    const { error: updateError } = await supabase
      .from("profile_addon_usage")
      .update({
        open_count: (existing.open_count ?? 0) + 1,
        last_opened_at: new Date().toISOString(),
      })
      .eq("user_id", user.id)
      .eq("feature_key", featureKey);
    return { error: updateError?.message ?? null };
  }

  const { error: insertError } = await supabase.from("profile_addon_usage").insert({
    user_id: user.id,
    feature_key: featureKey,
    open_count: 1,
    last_opened_at: new Date().toISOString(),
  });

  return { error: insertError?.message ?? null };
}

export async function loadAddonUsageSummaries(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("profile_addon_usage")
    .select("feature_key, open_count, last_opened_at");

  if (error) {
    return { summaries: [] as AddonUsageSummary[], error: error.message };
  }

  const map = new Map<string, AddonUsageSummary>();

  for (const row of (data ?? []) as Array<
    Pick<ProfileAddonUsage, "feature_key" | "open_count" | "last_opened_at">
  >) {
    const current = map.get(row.feature_key) ?? {
      feature_key: row.feature_key,
      user_count: 0,
      open_count: 0,
      last_opened_at: null as string | null,
    };
    current.user_count += 1;
    current.open_count += row.open_count ?? 0;
    if (
      !current.last_opened_at ||
      (row.last_opened_at && row.last_opened_at > current.last_opened_at)
    ) {
      current.last_opened_at = row.last_opened_at;
    }
    map.set(row.feature_key, current);
  }

  return {
    summaries: [...map.values()].sort((a, b) => b.open_count - a.open_count),
    error: null as string | null,
  };
}

export async function loadProfileAddonUsage(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("profile_addon_usage")
    .select("*")
    .eq("user_id", userId);

  return {
    usage: (data ?? []) as ProfileAddonUsage[],
    error: error?.message ?? null,
  };
}
