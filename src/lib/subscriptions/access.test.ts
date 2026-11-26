import { describe, expect, it } from "vitest";
import {
  isSubscriptionActive,
  resolveSubscriptionStatus,
} from "@/lib/subscriptions/access";

describe("subscription access", () => {
  it("treats active subscriptions past ends_on as expired", () => {
    expect(
      resolveSubscriptionStatus(
        {
          subscription_status: "active",
          subscription_ends_on: "2026-11-01",
        },
        new Date(2026, 10, 26),
      ),
    ).toBe("expired");
  });

  it("keeps trial open when ends_on is null", () => {
    expect(
      resolveSubscriptionStatus({
        subscription_status: "trial",
        subscription_ends_on: null,
      }),
    ).toBe("trial");
  });

  it("always allows admins", () => {
    expect(
      isSubscriptionActive({
        is_admin: true,
        subscription_status: "suspended",
        subscription_ends_on: null,
      }),
    ).toBe(true);
  });

  it("blocks suspended and expired non-admins", () => {
    expect(
      isSubscriptionActive({
        is_admin: false,
        subscription_status: "suspended",
        subscription_ends_on: null,
      }),
    ).toBe(false);

    expect(
      isSubscriptionActive(
        {
          is_admin: false,
          subscription_status: "active",
          subscription_ends_on: "2026-01-01",
        },
        new Date(2026, 10, 26),
      ),
    ).toBe(false);
  });
});
