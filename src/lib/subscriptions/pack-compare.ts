import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

export type PackCompareRow = {
  featureKey: string;
  titleAr: string;
  titleEn: string;
  soloPrice: number;
  inPacks: Record<string, boolean>;
};

export function buildPackCompareRows(
  addons: SubscriptionAddon[],
  packs: SubscriptionAddonPack[],
): PackCompareRow[] {
  const activePacks = packs.filter((pack) => pack.is_active);
  const paidAddons = addons
    .filter((addon) => addon.is_active)
    .sort((a, b) => a.sort_order - b.sort_order);

  return paidAddons.map((addon) => ({
    featureKey: addon.feature_key,
    titleAr: addon.title_ar,
    titleEn: addon.title_en,
    soloPrice: addon.price,
    inPacks: Object.fromEntries(
      activePacks.map((pack) => [pack.pack_key, pack.feature_keys.includes(addon.feature_key)]),
    ),
  }));
}

export function soloTotalForPack(addons: SubscriptionAddon[], pack: SubscriptionAddonPack) {
  const byKey = new Map(addons.map((addon) => [addon.feature_key, addon.price]));
  return pack.feature_keys.reduce((sum, key) => sum + (byKey.get(key) ?? 0), 0);
}
