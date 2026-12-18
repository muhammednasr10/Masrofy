import { describe, expect, it } from "vitest";
import { buildUnlockPaymentNote } from "@/lib/subscriptions/payment-methods";

describe("buildUnlockPaymentNote", () => {
  it("encodes payment method and reference for admin review", () => {
    expect(
      buildUnlockPaymentNote({
        method: "vodafone_cash",
        reference: "12345",
        extra: "اتدفعت النهارده",
      }),
    ).toContain("فودافون كاش");
    expect(
      buildUnlockPaymentNote({
        method: "instapay",
        reference: "ABC",
        lang: "en",
      }),
    ).toBe("Payment — InstaPay — Ref: ABC");
  });
});
