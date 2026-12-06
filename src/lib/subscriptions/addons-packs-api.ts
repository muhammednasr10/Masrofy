import type { SupabaseClient } from "@supabase/supabase-js";
import {
  DEFAULT_ADDON_PACK_SEED,
  type SubscriptionAddonPack,
} from "@/lib/subscriptions/addon-packs";

export async function loadSubscriptionAddonPacks(supabase: SupabaseClient) {
  const { data, error } = await supabase
    .from("subscription_addon_packs")
    .select("*")
    .order("sort_order", { ascending: true });

  if (error) {
    return {
      packs: [] as SubscriptionAddonPack[],
      error: error.message,
    };
  }

  const packs = (data ?? []) as SubscriptionAddonPack[];
  if (packs.length > 0) {
    return { packs, error: null as string | null };
  }

  const { error: upsertError } = await supabase
    .from("subscription_addon_packs")
    .upsert(DEFAULT_ADDON_PACK_SEED, { onConflict: "pack_key" });

  if (upsertError) {
    return { packs: [] as SubscriptionAddonPack[], error: upsertError.message };
  }

  const { data: seeded, error: reloadError } = await supabase
    .from("subscription_addon_packs")
    .select("*")
    .order("sort_order", { ascending: true });

  return {
    packs: (seeded ?? []) as SubscriptionAddonPack[],
    error: reloadError?.message ?? null,
  };
}

export async function adminUpsertAddonPack(
  supabase: SupabaseClient,
  input: { packKey: string; price: number; isActive: boolean },
) {
  const { data, error } = await supabase.rpc("admin_upsert_addon_pack", {
    p_pack_key: input.packKey,
    p_price: input.price,
    p_is_active: input.isActive,
  });

  if (!error && data) {
    return {
      pack: data as SubscriptionAddonPack,
      error: null as string | null,
    };
  }

  const { data: updated, error: updateError } = await supabase
    .from("subscription_addon_packs")
    .update({
      price: input.price,
      is_active: input.isActive,
      updated_at: new Date().toISOString(),
    })
    .eq("pack_key", input.packKey)
    .select("*")
    .maybeSingle();

  return {
    pack: (updated as SubscriptionAddonPack | null) ?? null,
    error: updateError?.message ?? error?.message ?? null,
  };
}
