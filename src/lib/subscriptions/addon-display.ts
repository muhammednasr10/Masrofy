import { packTitle, type SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";

export type UnlockTargetRef = {
  feature_key?: string | null;
  pack_key?: string | null;
};

export function formatAddonDateTime(value: string, formatLocale: string) {
  return new Intl.DateTimeFormat(formatLocale === "en" ? "en-GB" : "ar-EG", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function unlockTargetLabel(
  row: UnlockTargetRef,
  addons: SubscriptionAddon[],
  packs: SubscriptionAddonPack[],
  lang: "ar" | "en",
) {
  if (row.feature_key) {
    const addon = addons.find((item) => item.feature_key === row.feature_key);
    return addon ? addonTitle(addon, lang) : row.feature_key;
  }

  if (row.pack_key) {
    const pack = packs.find((item) => item.pack_key === row.pack_key);
    return pack ? packTitle(pack, lang) : row.pack_key;
  }

  return "—";
}
