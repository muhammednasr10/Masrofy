export const ANNUAL_DISCOUNT_RATE = 0.2;
export const DEFAULT_MONTHLY_PRICE = 99;
export const DEFAULT_CURRENCY = "EGP";

export type SubscriptionPricing = {
  monthlyPrice: number;
  currency: string;
};

export type ResolvedSubscriptionPricing = SubscriptionPricing & {
  annualPrice: number;
  annualSavings: number;
};

export function getAnnualSubscriptionPrice(monthlyPrice: number) {
  const yearlyFull = monthlyPrice * 12;
  return Math.round(yearlyFull * (1 - ANNUAL_DISCOUNT_RATE) * 100) / 100;
}

export function getAnnualSavings(monthlyPrice: number) {
  return Math.round(monthlyPrice * 12 * ANNUAL_DISCOUNT_RATE * 100) / 100;
}

export function buildSubscriptionPricing(
  monthlyPrice: number,
  currency = DEFAULT_CURRENCY,
): ResolvedSubscriptionPricing {
  const safeMonthly = Number.isFinite(monthlyPrice) ? Math.max(0, monthlyPrice) : 0;

  return {
    monthlyPrice: safeMonthly,
    currency,
    annualPrice: getAnnualSubscriptionPrice(safeMonthly),
    annualSavings: getAnnualSavings(safeMonthly),
  };
}

export const DEFAULT_SUBSCRIPTION_PRICING = buildSubscriptionPricing(
  DEFAULT_MONTHLY_PRICE,
  DEFAULT_CURRENCY,
);
