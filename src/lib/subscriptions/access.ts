import type { Profile, SubscriptionStatus } from "@/lib/types/database";

export const SUBSCRIPTION_BLOCKED_PATH = "/subscription-blocked";
export const SUBSCRIPTION_STATUSES = ["trial", "active", "suspended", "expired"] as const;

export type SubscriptionAccessInput = Pick<
  Profile,
  "is_admin" | "subscription_status" | "subscription_ends_on"
>;

export function isSubscriptionStatus(value: string): value is SubscriptionStatus {
  return (SUBSCRIPTION_STATUSES as readonly string[]).includes(value);
}

/** Effective status: active/trial past ends_on become expired. */
export function resolveSubscriptionStatus(
  profile: Pick<Profile, "subscription_status" | "subscription_ends_on">,
  asOf = new Date(),
): SubscriptionStatus {
  const status = profile.subscription_status;
  const endsOn = profile.subscription_ends_on?.slice(0, 10) ?? null;

  if ((status === "active" || status === "trial") && endsOn) {
    const asOfKey = [
      asOf.getFullYear(),
      String(asOf.getMonth() + 1).padStart(2, "0"),
      String(asOf.getDate()).padStart(2, "0"),
    ].join("-");

    if (endsOn < asOfKey) {
      return "expired";
    }
  }

  return status;
}

export function isSubscriptionActive(
  profile: SubscriptionAccessInput,
  asOf = new Date(),
): boolean {
  if (profile.is_admin) {
    return true;
  }

  const status = resolveSubscriptionStatus(profile, asOf);
  return status === "trial" || status === "active";
}
