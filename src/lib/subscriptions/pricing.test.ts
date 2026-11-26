import { describe, expect, it } from "vitest";
import {
  buildSubscriptionPricing,
  DEFAULT_SUBSCRIPTION_PRICING,
  getAnnualSavings,
  getAnnualSubscriptionPrice,
} from "@/lib/subscriptions/pricing";

describe("subscription pricing", () => {
  it("applies a 20% annual discount vs twelve months", () => {
    expect(getAnnualSubscriptionPrice(100)).toBe(960);
    expect(getAnnualSavings(100)).toBe(240);
    expect(buildSubscriptionPricing(99, "EGP")).toEqual({
      monthlyPrice: 99,
      currency: "EGP",
      annualPrice: 950.4,
      annualSavings: 237.6,
    });
    expect(DEFAULT_SUBSCRIPTION_PRICING.monthlyPrice).toBe(99);
  });
});
