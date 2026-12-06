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

    if (addonLoading) {
      return cards;
    }

    return cards.filter((card) => canAccessRoute(card.href));
  }, [addonLoading, canAccessRoute, data, formatCurrency, maskBalance, t]);
}
