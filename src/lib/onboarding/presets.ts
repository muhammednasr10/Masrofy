export const ONBOARDING_CATEGORY_PRESETS = [
  { name: "طعام", icon: "🍔", color: "#f97316" },
  { name: "مواصلات", icon: "🚗", color: "#3b82f6" },
  { name: "فواتير", icon: "💡", color: "#eab308" },
  { name: "تسوق", icon: "🛒", color: "#ec4899" },
  { name: "صحة", icon: "💊", color: "#22c55e" },
  { name: "ترفيه", icon: "🎬", color: "#a855f7" },
  { name: "ملابس", icon: "👕", color: "#6366f1" },
  { name: "هدايا", icon: "🎁", color: "#f43f5e" },
  { name: "اشتراكات", icon: "🔁", color: "#0ea5e9" },
  { name: "أقساط", icon: "📅", color: "#78716c" },
  { name: "سلفة", icon: "🤝", color: "#0ea5e9" },
  { name: "رد السلفة", icon: "↩️", color: "#14b8a6" },
  { name: "أمانة", icon: "🔐", color: "#f59e0b" },
  { name: "رد الأمانة", icon: "🔓", color: "#d97706" },
  { name: "ادّخار", icon: "🎯", color: "#10b981" },
  { name: "أخرى", icon: "📦", color: "#64748b" },
];

export const ONBOARDING_WALLET_TYPES = [
  { value: "bank", labelKey: "wallets.typeBank", icon: "🏦" },
  { value: "cash", labelKey: "wallets.typeCash", icon: "💵" },
  { value: "wallet", labelKey: "wallets.typeEwallet", icon: "📱" },
] as const;

export const ONBOARDING_PLAN_CATEGORY_RATIOS: Record<string, number> = {
  طعام: 0.2,
  فواتير: 0.15,
  مواصلات: 0.1,
};
