import { useMemo } from "react";
import { useDashboardBalanceVisibility } from "@/components/dashboard/DashboardBalanceVisibility";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import { useFormat } from "@/hooks/useFormat";
import {
  buildDashboardHubCards,
  type DashboardHubCard,
} from "@/lib/dashboard/hub-cards";
import type { DashboardData } from "@/lib/dashboard";
import { isRouteOpenWithoutAddon } from "@/lib/guide/filter-by-addons";

export type { DashboardHubCard, DashboardHubStat } from "@/lib/dashboard/hub-cards";

export function useDashboardHubCards(data: DashboardData): DashboardHubCard[] {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const { maskBalance } = useDashboardBalanceVisibility();
  const { canAccessRoute, loading: addonLoading } = useAddonAccess();

  return useMemo(() => {
    const cards = buildDashboardHubCards({
      data,
      t,
      money: (value) => maskBalance(formatCurrency(value, data.currency)),
    });

    // While access is loading, only show always-open cards (no locked-page flash).
    if (addonLoading) {
      return cards.filter((card) => isRouteOpenWithoutAddon(card.href));
    }

    // Soft-lock: keep locked add-on cards visible but marked.
    return cards.map((card) => ({
      ...card,
      locked: !canAccessRoute(card.href),
    }));
  }, [addonLoading, canAccessRoute, data, formatCurrency, maskBalance, t]);
}
