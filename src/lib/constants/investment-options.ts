import type { CollectionPeriod, InvestmentType } from "@/lib/types/database";

export const investmentTypeOptions: Array<{ value: InvestmentType; labelKey: string }> = [
  { value: "stock", labelKey: "investments.typeStock" },
  { value: "gold", labelKey: "investments.typeGold" },
  { value: "crypto", labelKey: "investments.typeCrypto" },
  { value: "fund", labelKey: "investments.typeFund" },
  { value: "real_estate", labelKey: "investments.typeRealEstate" },
  { value: "other", labelKey: "investments.typeOther" },
];

export const investmentIconOptions = [
  "📈",
  "📊",
  "💰",
  "🪙",
  "💎",
  "🏠",
  "🏦",
  "🌐",
  "⚡",
  "🏛️",
  "💼",
  "🔒",
];

export const investmentColorOptions = [
  "#3b82f6",
  "#6366f1",
  "#8b5cf6",
  "#06b6d4",
  "#14b8a6",
  "#22c55e",
  "#eab308",
  "#f97316",
  "#ef4444",
  "#ec4899",
  "#64748b",
  "#a16207",
];

export const defaultInvestmentIcon = investmentIconOptions[0];
export const defaultInvestmentColor = investmentColorOptions[0];

export const investmentUnitOptions: Array<{ value: string; labelKey: string }> = [
  { value: "سهم", labelKey: "investments.unitShare" },
  { value: "جرام", labelKey: "investments.unitGram" },
  { value: "وحدة", labelKey: "investments.unitUnit" },
  { value: "عملة", labelKey: "investments.unitCurrency" },
  { value: "متر", labelKey: "investments.unitMeter" },
];

export const collectionPeriodOptions: Array<{
  value: CollectionPeriod;
  labelKey: string;
}> = [
  { value: "monthly", labelKey: "investments.periodMonthly" },
  { value: "annual", labelKey: "investments.periodAnnual" },
];
