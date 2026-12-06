export const DEFAULT_ANNUAL_DISCOUNT_PERCENT = 20;
export const DEFAULT_ANNUAL_DISCOUNT_RATE = DEFAULT_ANNUAL_DISCOUNT_PERCENT / 100;
/** @deprecated Prefer DEFAULT_ANNUAL_DISCOUNT_RATE / percent from settings */
export const ANNUAL_DISCOUNT_RATE = DEFAULT_ANNUAL_DISCOUNT_RATE;
export const DEFAULT_MONTHLY_PRICE = 99;
export const DEFAULT_CURRENCY = "EGP";

export type SubscriptionPricing = {
  monthlyPrice: number;
  currency: string;
  annualDiscountPercent: number;
};

export type ResolvedSubscriptionPricing = SubscriptionPricing & {
  annualDiscountRate: number;
  annualPrice: number;
  annualSavings: number;
};

export function normalizeAnnualDiscountPercent(value: number | null | undefined) {
  if (!Number.isFinite(value)) {
    return DEFAULT_ANNUAL_DISCOUNT_PERCENT;
  }

  return Math.min(100, Math.max(0, Number(value)));
}

export function getAnnualSubscriptionPrice(
  monthlyPrice: number,
  annualDiscountPercent = DEFAULT_ANNUAL_DISCOUNT_PERCENT,
) {
  const rate = normalizeAnnualDiscountPercent(annualDiscountPercent) / 100;
  const yearlyFull = monthlyPrice * 12;
  return Math.round(yearlyFull * (1 - rate) * 100) / 100;
}

export function getAnnualSavings(
  monthlyPrice: number,
  annualDiscountPercent = DEFAULT_ANNUAL_DISCOUNT_PERCENT,
) {
  const rate = normalizeAnnualDiscountPercent(annualDiscountPercent) / 100;
  return Math.round(monthlyPrice * 12 * rate * 100) / 100;
}

export function buildSubscriptionPricing(
  monthlyPrice: number,
  currency = DEFAULT_CURRENCY,
  annualDiscountPercent = DEFAULT_ANNUAL_DISCOUNT_PERCENT,
): ResolvedSubscriptionPricing {
  const safeMonthly = Number.isFinite(monthlyPrice) ? Math.max(0, monthlyPrice) : 0;
  const discountPercent = normalizeAnnualDiscountPercent(annualDiscountPercent);

  return {
    monthlyPrice: safeMonthly,
    currency,
    annualDiscountPercent: discountPercent,
    annualDiscountRate: discountPercent / 100,
    annualPrice: getAnnualSubscriptionPrice(safeMonthly, discountPercent),
    annualSavings: getAnnualSavings(safeMonthly, discountPercent),
  };
}

export const DEFAULT_SUBSCRIPTION_PRICING = buildSubscriptionPricing(
  DEFAULT_MONTHLY_PRICE,
  DEFAULT_CURRENCY,
  DEFAULT_ANNUAL_DISCOUNT_PERCENT,
);
