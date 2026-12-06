export type SubscriptionAddon = {
  feature_key: string;
  title_ar: string;
  title_en: string;
  route_path: string;
  price: number;
  requires_purchase: boolean;
  is_active: boolean;
  sort_order: number;
  updated_at?: string;
};

/** Default catalog used for seeding when the DB table is empty. */
export const DEFAULT_SUBSCRIPTION_ADDON_SEED: Array<
  Omit<SubscriptionAddon, "updated_at">
> = [
  {
    feature_key: "reports",
    title_ar: "التقارير",
    title_en: "Reports",
    route_path: "/reports",
    price: 49,
    requires_purchase: false,
    is_active: true,
    sort_order: 10,
  },
  {
    feature_key: "investments",
    title_ar: "الاستثمارات",
    title_en: "Investments",
    route_path: "/investments",
    price: 79,
    requires_purchase: false,
    is_active: true,
    sort_order: 20,
  },
  {
    feature_key: "savings",
    title_ar: "الأهداف الادخارية",
    title_en: "Savings goals",
    route_path: "/savings",
    price: 39,
    requires_purchase: false,
    is_active: true,
    sort_order: 30,
  },
  {
    feature_key: "debts",
    title_ar: "الديون",
    title_en: "Debts",
    route_path: "/debts",
    price: 39,
    requires_purchase: false,
    is_active: true,
    sort_order: 40,
  },
  {
    feature_key: "friends",
    title_ar: "العلاقات",
    title_en: "Friends",
    route_path: "/friends",
    price: 29,
    requires_purchase: false,
    is_active: true,
    sort_order: 50,
  },
];

export type ProfileAddon = {
  user_id: string;
  feature_key: string;
  unlocked_at: string;
  unlocked_by: string | null;
  note: string | null;
};

export function addonTitle(addon: SubscriptionAddon, locale: "ar" | "en") {
  return locale === "en" ? addon.title_en : addon.title_ar;
}

export function findAddonByPath(addons: SubscriptionAddon[], pathname: string) {
  return (
    addons.find(
      (addon) =>
        addon.is_active &&
        (pathname === addon.route_path || pathname.startsWith(`${addon.route_path}/`)),
    ) ?? null
  );
}

export function canAccessAddon(input: {
  addon: SubscriptionAddon | null;
  unlockedKeys: Set<string>;
  isAdmin: boolean;
  trialKeys?: Set<string>;
}) {
  const { addon, unlockedKeys, isAdmin, trialKeys } = input;

  if (!addon || !addon.is_active) {
    return true;
  }

  if (isAdmin || !addon.requires_purchase) {
    return true;
  }

  if (unlockedKeys.has(addon.feature_key)) {
    return true;
  }

  return Boolean(trialKeys?.has(addon.feature_key));
}
