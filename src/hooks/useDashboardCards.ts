import { useMemo } from "react";
import { useDashboardBalanceVisibility } from "@/components/dashboard/DashboardBalanceVisibility";
import type { DashboardSectionCardProps } from "@/components/dashboard/DashboardSectionCard";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import type { DashboardData } from "@/lib/dashboard";
export function useDashboardCards(data: DashboardData): {
  planCards: DashboardSectionCardProps[];
  flowCards: DashboardSectionCardProps[];
  walletCard: DashboardSectionCardProps;
} {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const { maskBalance } = useDashboardBalanceVisibility();

  return useMemo(() => {
    const formatAmount = (value: number) => formatCurrency(value, data.currency);

    const planComparison = data.planComparison;
    const planValue = (planned: number) =>
      planComparison.hasPlan ? formatAmount(planned) : t("dashboard.planNoPlanValue");

    const planCards: DashboardSectionCardProps[] = [
      {
        href: "/plan",
        icon: "💰",
        title: t("dashboard.planIncomeTitle"),
        description: t("dashboard.planDesc"),
        primaryValue: planValue(planComparison.income.planned),
        tone: "emerald",
      },
      {
        href: "/plan",
        icon: "📋",
        title: t("dashboard.planExpensesTitle"),
        description: t("dashboard.planDesc"),
        primaryValue: planValue(planComparison.expenses.planned),
        tone: "amber",
      },
    ];

    const flowCards: DashboardSectionCardProps[] = [
      {
        href: "/expenses",
        icon: "💵",
        title: t("dashboard.incomeTitle"),
        description: t("dashboard.netMonthDesc"),
        primaryValue: maskBalance(formatAmount(data.summary.totalIncome)),
        tone: "emerald",
      },
      {
        href: "/expenses",
        icon: "💸",
        title: t("dashboard.expensesTitle"),
        description: t("dashboard.expensesDesc"),
        primaryValue: maskBalance(formatAmount(data.summary.totalExpenses)),
        secondaryValue:
          data.dueRecurringCount > 0
            ? t("dashboard.expensesRecurringDue", { count: String(data.dueRecurringCount) })
            : undefined,
        tone: "red",
      },
      {
        href: "/expenses",
        icon: "📊",
        title: t("dashboard.netMonthTitle"),
        description: t("dashboard.netMonthDesc"),
        primaryValue: maskBalance(formatAmount(data.summary.balance)),
        tone: "sky",
      },
    ];

    const walletSecondaryParts: string[] = [];
    if (data.portfolio.custodyTotal > 0) {
      walletSecondaryParts.push(
        t("dashboard.walletsCustodyLine", {
          amount: formatAmount(data.portfolio.custodyTotal),
        }),
      );
    }
    if (data.portfolio.personalAvailable < 0) {
      walletSecondaryParts.push(
        t("dashboard.walletsDeficitLine", {
          amount: formatAmount(-data.portfolio.personalAvailable),
        }),
      );
    } else if (data.portfolio.custodyTotal > 0) {
      walletSecondaryParts.push(
        t("dashboard.walletsPersonalLine", {
          amount: formatAmount(data.portfolio.personalAvailable),
        }),
      );
    }
    if (data.portfolio.creditTotal > 0) {
      walletSecondaryParts.push(
        t("dashboard.walletsCreditDue", {
          amount: formatAmount(data.portfolio.creditTotal),
        }),
      );
    }

    const walletCard: DashboardSectionCardProps = {
      href: "/wallets",
      icon: "👛",
      title: t("dashboard.walletsTitle"),
      description: t("dashboard.walletsDesc"),
      primaryValue: maskBalance(formatAmount(data.portfolio.assetTotal)),
      secondaryValue: walletSecondaryParts.length
        ? walletSecondaryParts.join(" · ")
        : undefined,
      tone: data.portfolio.personalAvailable < 0 ? "red" : "emerald",
    };

    return { planCards, flowCards, walletCard };
  }, [data, formatCurrency, maskBalance, t]);
}
