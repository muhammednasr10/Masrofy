import type { CardKind, WalletType } from "@/lib/types/database";

export type { WalletType };

export const walletTypeOptions: Array<{ value: WalletType; labelKey: string }> = [
  { value: "bank", labelKey: "wallets.typeBank" },
  { value: "cash", labelKey: "wallets.typeCash" },
  { value: "wallet", labelKey: "wallets.typeEwallet" },
  { value: "card", labelKey: "wallets.typeCard" },
];

export const cardKindOptions: Array<{ value: CardKind; labelKey: string }> = [
  { value: "debit", labelKey: "wallets.cardDebit" },
  { value: "credit", labelKey: "wallets.cardCredit" },
];

export const walletIconOptions = [
  "🏦",
  "🏛️",
  "💳",
  "💵",
  "💰",
  "👛",
  "📱",
  "💎",
  "🪙",
  "🏧",
  "💼",
  "🏠",
  "📈",
];

export const walletColorOptions = [
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#06b6d4",
  "#14b8a6",
  "#22c55e",
  "#84cc16",
  "#eab308",
  "#f97316",
  "#ef4444",
  "#ec4899",
  "#64748b",
];

export const defaultWalletColor = walletColorOptions[0];
export const defaultWalletIcon = "🏦";

export const defaultWalletsSeed = [
  { name: "بنك مصر", wallet_type: "bank" as const, icon: "🏦", color: "#3b82f6", is_default: true },
  { name: "بنك CIB", wallet_type: "bank" as const, icon: "🏦", color: "#6366f1", is_default: false },
  { name: "محفظة شخصية", wallet_type: "cash" as const, icon: "💵", color: "#22c55e", is_default: false },
];
