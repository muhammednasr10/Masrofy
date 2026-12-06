import type { SupabaseClient } from "@supabase/supabase-js";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

export async function adminUpsertSubscriptionAddon(
  supabase: SupabaseClient,
  input: {
    featureKey: string;
    price: number;
    requiresPurchase: boolean;
    isActive?: boolean;
  },
) {
  const { data, error } = await supabase.rpc("admin_upsert_subscription_addon", {
    p_feature_key: input.featureKey,
    p_price: input.price,
    p_requires_purchase: input.requiresPurchase,
    p_is_active: input.isActive ?? true,
  });

  if (!error && data) {
    return {
      addon: data as SubscriptionAddon,
      error: null as string | null,
    };
  }

  // Fallback before RPC exists: direct update for admins.
  const { data: updated, error: updateError } = await supabase
    .from("subscription_addons")
    .update({
      price: input.price,
      requires_purchase: input.requiresPurchase,
      is_active: input.isActive ?? true,
      updated_at: new Date().toISOString(),
    })
    .eq("feature_key", input.featureKey)
    .select("*")
    .maybeSingle();

  return {
    addon: (updated as SubscriptionAddon | null) ?? null,
    error: updateError?.message ?? error?.message ?? null,
  };
}

export async function adminSetProfileAddon(
  supabase: SupabaseClient,
  input: {
    userId: string;
    featureKey: string;
    unlocked: boolean;
    note?: string | null;
  },
) {
  const { error } = await supabase.rpc("admin_set_profile_addon", {
    p_user_id: input.userId,
    p_feature_key: input.featureKey,
    p_unlocked: input.unlocked,
    p_note: input.note ?? null,
  });

  if (!error) {
    return { error: null as string | null };
  }

  if (input.unlocked) {
    const { error: upsertError } = await supabase.from("profile_addons").upsert(
      {
        user_id: input.userId,
        feature_key: input.featureKey,
        note: input.note ?? null,
        unlocked_at: new Date().toISOString(),
      },
      { onConflict: "user_id,feature_key" },
    );
    return { error: upsertError?.message ?? error.message };
  }

  const { error: deleteError } = await supabase
    .from("profile_addons")
    .delete()
    .eq("user_id", input.userId)
    .eq("feature_key", input.featureKey);

  return { error: deleteError?.message ?? error.message };
}
