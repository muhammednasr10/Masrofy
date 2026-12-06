import type { Profile } from "@/lib/types/database";

const INACTIVE_AFTER_MS = 30 * 24 * 60 * 60 * 1000;

export function getSubscriberActivityAt(profile: Profile) {
  return profile.last_seen_at ?? profile.last_sign_in_at ?? profile.created_at ?? null;
}

export function isSubscriberInactiveOverMonth(
  profile: Profile,
  now = Date.now(),
) {
  const activityAt = getSubscriberActivityAt(profile);

  if (!activityAt) {
    return true;
  }

  const timestamp = new Date(activityAt).getTime();

  if (!Number.isFinite(timestamp)) {
    return true;
  }

  return now - timestamp > INACTIVE_AFTER_MS;
}
