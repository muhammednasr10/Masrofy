import {
  getAdminRequestDigestMeta,
  markAdminRequestAlertSeen,
  shouldShowAdminRequestAlert,
} from "@/lib/alerts/admin-request-digest";
import type { DashboardAlert } from "@/lib/alerts/dashboard";
import type { Translator } from "@/i18n/translate";

const REQUEST_ALERT_ID = "addon-unlock-requests";

/**
 * Cap unlock-request admin alerts to once/day unless pending count rises.
 * Mutates a shallow-copied alerts array and marks digest state when shown.
 */
export function applyAdminRequestDigestAlerts(
  alerts: DashboardAlert[],
  t: Translator,
): DashboardAlert[] {
  const next = [...alerts];
  const requestIndex = next.findIndex((alert) => alert.id === REQUEST_ALERT_ID);

  if (requestIndex < 0) {
    return next;
  }

  const requestAlert = next[requestIndex];
  const pendingCount = requestAlert.metaCount ?? 0;

  if (!shouldShowAdminRequestAlert(pendingCount)) {
    next.splice(requestIndex, 1);
    return next;
  }

  const digest = getAdminRequestDigestMeta(pendingCount);
  if (digest.isDigest && digest.newCount > 0) {
    next[requestIndex] = {
      ...requestAlert,
      description: t("alertItems.addonRequestsDigestDesc", {
        newCount: String(digest.newCount),
        count: String(pendingCount),
      }),
    };
  }

  markAdminRequestAlertSeen(pendingCount);
  return next;
}
