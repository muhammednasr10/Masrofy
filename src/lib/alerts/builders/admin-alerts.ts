import type { Translator } from "@/i18n/translate";
import type { DashboardAlert } from "@/lib/alerts/dashboard";

export function buildAdminAlerts({
  t,
  pendingCategorySuggestions = 0,
  pendingAddonUnlockRequests = 0,
}: {
  t: Translator;
  pendingCategorySuggestions?: number;
  pendingAddonUnlockRequests?: number;
}): DashboardAlert[] {
  const alerts: DashboardAlert[] = [];

  // Keep previous unshift order: category suggestions above unlock requests.
  if (pendingCategorySuggestions > 0) {
    alerts.push({
      id: "category-suggestions",
      tone: "indigo",
      icon: "🏷️",
      title: t("alertItems.categorySuggestionTitle"),
      description: t("alertItems.categorySuggestionDesc", {
        count: String(pendingCategorySuggestions),
      }),
      actionLabel: t("alertItems.categorySuggestionAction"),
      href: "/admin/settings?tab=defaults",
    });
  }

  if (pendingAddonUnlockRequests > 0) {
    alerts.push({
      id: "addon-unlock-requests",
      tone: "amber",
      icon: "🔓",
      title: t("alertItems.addonRequestsTitle"),
      description: t("alertItems.addonRequestsDesc", {
        count: String(pendingAddonUnlockRequests),
      }),
      actionLabel: t("alertItems.addonRequestsAction"),
      href: "/admin/settings?tab=requests",
      metaCount: pendingAddonUnlockRequests,
    });
  }

  return alerts;
}
