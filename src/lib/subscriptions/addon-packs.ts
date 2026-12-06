export type SubscriptionAddonPack = {
  pack_key: string;
  title_ar: string;
  title_en: string;
  description_ar: string;
  description_en: string;
  feature_keys: string[];
  price: number;
  is_active: boolean;
  sort_order: number;
  updated_at?: string;
};

export const DEFAULT_ADDON_PACK_SEED: Array<Omit<SubscriptionAddonPack, "updated_at">> = [
  {
    pack_key: "insights",
    title_ar: "باقة الرؤية",
    title_en: "Insights pack",
    description_ar: "تقارير + أهداف ادخارية بسعر أوفر من الفتح المنفرد.",
    description_en: "Reports + savings goals cheaper than buying each alone.",
    feature_keys: ["reports", "savings"],
    price: 69,
    is_active: true,
    sort_order: 10,
  },
  {
    pack_key: "money_tools",
    title_ar: "باقة أدوات الفلوس",
    title_en: "Money tools pack",
    description_ar: "استثمارات + ديون لمتابعة الأصول والالتزامات.",
    description_en: "Investments + debts to track assets and obligations.",
    feature_keys: ["investments", "debts"],
    price: 99,
    is_active: true,
    sort_order: 20,
  },
  {
    pack_key: "complete",
    title_ar: "الباقة الكاملة",
    title_en: "Complete pack",
    description_ar: "كل الصفحات الإضافية في عرض واحد.",
    description_en: "All paid add-on pages in one offer.",
    feature_keys: ["reports", "investments", "savings", "debts", "friends"],
    price: 149,
    is_active: true,
    sort_order: 30,
  },
];

export function packTitle(pack: SubscriptionAddonPack, locale: "ar" | "en") {
  return locale === "en" ? pack.title_en : pack.title_ar;
}

export function packDescription(pack: SubscriptionAddonPack, locale: "ar" | "en") {
  return locale === "en" ? pack.description_en : pack.description_ar;
}

export function packsForFeature(packs: SubscriptionAddonPack[], featureKey: string) {
  return packs.filter(
    (pack) => pack.is_active && pack.feature_keys.includes(featureKey),
  );
}
