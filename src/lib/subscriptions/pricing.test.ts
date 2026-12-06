import { describe, expect, it } from "vitest";
import {
  buildSubscriptionPricing,
  DEFAULT_SUBSCRIPTION_PRICING,
  getAnnualSavings,
  getAnnualSubscriptionPrice,
} from "@/lib/subscriptions/pricing";

describe("subscription pricing", () => {
  it("applies a configurable annual discount vs twelve months", () => {
    expect(getAnnualSubscriptionPrice(100, 20)).toBe(960);
    expect(getAnnualSavings(100, 20)).toBe(240);
    expect(buildSubscriptionPricing(99, "EGP", 20)).toEqual({
      monthlyPrice: 99,
      currency: "EGP",
      annualDiscountPercent: 20,
      annualDiscountRate: 0.2,
      annualPrice: 950.4,
      annualSavings: 237.6,
    });
    expect(buildSubscriptionPricing(100, "EGP", 10).annualPrice).toBe(1080);
    expect(DEFAULT_SUBSCRIPTION_PRICING.monthlyPrice).toBe(99);
    expect(DEFAULT_SUBSCRIPTION_PRICING.annualDiscountPercent).toBe(20);
  });
});
