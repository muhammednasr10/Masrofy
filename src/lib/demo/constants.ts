/** Marker on the demo profile — re-seed only touches this isolated account. */
export const DEMO_ACCOUNT_MARKER = "[masrofy-demo-account]";

export const DEMO_FULL_NAME = "حساب العرض";

export const DEMO_SEED_NOTE_PREFIX = "[demo-seed]";

export const DEMO_CURRENCY = "EGP";

/** Known production host from README/.env.example — refuse unless explicitly allowed. */
export const KNOWN_PRODUCTION_SUPABASE_HOST = "ltqmfnpxjpguaqpwidkz.supabase.co";

export type DemoWalletKey = "cash" | "bank" | "ewallet";

export type DemoCategoryKey =
  | "food"
  | "transport"
  | "bills"
  | "home"
  | "health"
  | "entertainment"
  | "salary"
  | "extra_income";

export const DEMO_WALLET_DEFS: Record<
  DemoWalletKey,
  {
    name: string;
    wallet_type: "cash" | "bank" | "wallet";
    icon: string;
    color: string;
    opening_balance: number;
    is_default: boolean;
    sort_order: number;
  }
> = {
  bank: {
    name: "حساب بنكي",
    wallet_type: "bank",
    icon: "🏦",
    color: "#3b82f6",
    opening_balance: 8500,
    is_default: true,
    sort_order: 0,
  },
  cash: {
    name: "كاش",
    wallet_type: "cash",
    icon: "💵",
    color: "#22c55e",
    opening_balance: 500,
    is_default: false,
    sort_order: 1,
  },
  ewallet: {
    name: "محفظة إلكترونية",
    wallet_type: "wallet",
    icon: "📱",
    color: "#0ea5e9",
    opening_balance: 0,
    is_default: false,
    sort_order: 2,
  },
};

export const DEMO_CATEGORY_DEFS: Record<
  DemoCategoryKey,
  {
    name: string;
    icon: string;
    color: string;
    flow: "income" | "expense";
    sort_order: number;
  }
> = {
  food: { name: "طعام", icon: "🍔", color: "#f97316", flow: "expense", sort_order: 1 },
  transport: { name: "مواصلات", icon: "🚗", color: "#3b82f6", flow: "expense", sort_order: 2 },
  bills: { name: "فواتير", icon: "💡", color: "#eab308", flow: "expense", sort_order: 3 },
  home: { name: "منزل", icon: "🏠", color: "#78716c", flow: "expense", sort_order: 4 },
  health: { name: "صحة", icon: "💊", color: "#22c55e", flow: "expense", sort_order: 5 },
  entertainment: { name: "ترفيه", icon: "🎬", color: "#a855f7", flow: "expense", sort_order: 6 },
  salary: { name: "راتب", icon: "💼", color: "#059669", flow: "income", sort_order: 10 },
  extra_income: {
    name: "دخل إضافي",
    icon: "✨",
    color: "#14b8a6",
    flow: "income",
    sort_order: 11,
  },
};
