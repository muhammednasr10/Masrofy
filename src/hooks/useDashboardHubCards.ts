import { useMemo } from "react";
import { useDashboardBalanceVisibility } from "@/components/dashboard/DashboardBalanceVisibility";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { getSpendDailyAverages } from "@/lib/dashboard/spend-averages";
import { getMonthSpendLeft } from "@/lib/dashboard/spend-left";
import type { DashboardData } from "@/lib/dashboard";

export type DashboardHubStat = {
  label: string;
  value: string;
  tone?: "default" | "good" | "bad";
};

export type DashboardHubCard = {
  href: string;
  icon: string;
  title: string;
  description: string;
  primaryValue?: string;
  secondaryValue?: string;
  stats?: DashboardHubStat[];
  tone: "emerald" | "red" | "indigo" | "amber" | "slate" | "sky";
};

export function useDashboardHubCards(data: DashboardData): DashboardHubCard[] {
  const t = useTranslations();
  const { formatCurrency } = useFormat();
  const { maskBalance } = useDashboardBalanceVisibility();

  return useMemo(() => {
    const money = (value: number) => maskBalance(formatCurrency(value, data.currency));
    const spend = getMonthSpendLeft(data.planComparison);
    const spendAverages = getSpendDailyAverages(data.planComparison);
    const planStats: DashboardHubStat[] | undefined = data.planComparison.hasPlan
      ? [
          {
            label: t("dashboard.planIncomeTitle"),
            value: money(data.planComparison.income.planned),
          },
          {
            label: t("dashboard.planExpensesTitle"),
            value: money(data.planComparison.expenses.planned),
          },
          {
            label:
              spend.hasPlan && spend.remaining < 0
                ? t("dashboard.planOverValue")
                : t("dashboard.planRemainingValue"),
            value: spend.hasPlan ? money(Math.abs(spend.remaining)) : money(0),
            tone: spend.hasPlan && spend.remaining < 0 ? "bad" : "good",
          },
        ]
      : undefined;

    return [
      {
        href: "/plan",
        icon: "📋",
        title: t("nav.plan"),
        description: t("dashboard.planDesc"),
        primaryValue: data.planComparison.hasPlan ? undefined : t("dashboard.planNoPlanValue"),
        secondaryValue: data.planComparison.hasPlan ? undefined : t("dashboard.planNoPlan"),
        stats: planStats,
        tone: "amber" as const,
      },
      {
        href: "/expenses",
        icon: "🧾",
        title: t("nav.expenses"),
        description: t("dashboard.expensesDesc"),
        stats: [
          {
            label: t("dashboard.incomeTitle"),
            value: money(data.summary.totalIncome),
            tone: "good" as const,
          },
          {
            label: t("dashboard.expensesTitle"),
            value: money(data.summary.totalExpenses),
            tone: "bad" as const,
          },
          {
            label: t("dashboard.netMonthTitle"),
            value: money(data.summary.balance),
            tone: data.summary.balance >= 0 ? ("good" as const) : ("bad" as const),
          },
        ],
        tone: "sky" as const,
      },
      {
        href: "/wallets",
        icon: "👛",
        title: t("nav.wallets"),
        description: t("dashboard.walletsDesc"),
        stats: [
          {
            label: t("dashboard.walletsTotalCount"),
            value: String(data.walletKindCounts.total),
          },
          ...(
            [
              ["cash", data.walletKindCounts.cash],
              ["bank", data.walletKindCounts.bank],
              ["wallet", data.walletKindCounts.wallet],
              ["debit", data.walletKindCounts.debit],
              ["credit", data.walletKindCounts.credit],
            ] as const
          )
            .filter(([, count]) => count > 0)
            .map(([kind, count]) => ({
              label: t(`dashboard.walletKind.${kind}`),
              value: String(count),
            })),
        ],
        tone: "emerald" as const,
      },
      {
        href: "/reports",
        icon: "📊",
        title: t("nav.reports"),
        description: t("dashboard.reportsDesc"),
        stats: [
          {
            label: t("dashboard.reportsTopSpendCategory"),
            value: data.topCategory
              ? t("dashboard.reportsTopCategoryValue", {
                  icon: data.topCategory.icon,
                  name: data.topCategory.name,
                  amount: money(data.topCategory.total),
                })
              : t("dashboard.reportsTopCategoryEmpty"),
          },
          {
            label: t("dashboard.reportsAvgVsPlan"),
            value: spendAverages.hasPlan
              ? t("dashboard.reportsAvgVsPlanValue", {
                  actual: money(spendAverages.actualDaily),
                  planned: money(spendAverages.plannedDaily),
                })
              : t("dashboard.planNoPlanValue"),
            tone: spendAverages.hasPlan
              ? spendAverages.actualDaily > spendAverages.plannedDaily
                ? ("bad" as const)
                : ("good" as const)
              : ("default" as const),
          },
        ],
        tone: "indigo" as const,
      },
      {
        href: "/investments",
        icon: "📈",
        title: t("nav.investments"),
        description: t("dashboard.investmentsDesc"),
        stats: [
          {
            label: t("dashboard.investmentsEntities"),
            value: String(data.investmentCount),
          },
          {
            label: t("dashboard.investmentsCostBasis"),
            value: money(data.investmentSummary.totalCostBasis),
          },
          {
            label: t("dashboard.investmentsCurrentValue"),
            value: money(data.investmentSummary.totalCurrentValue),
          },
          {
            label: t("dashboard.investmentsReturnPercent"),
            value:
              data.investmentSummary.totalReturnPercent != null
                ? t("dashboard.investmentsReturnPercentValue", {
                    percent: `${data.investmentSummary.totalReturnPercent >= 0 ? "+" : ""}${data.investmentSummary.totalReturnPercent.toFixed(1)}`,
                  })
                : t("dashboard.investmentsReturnPercentEmpty"),
            tone:
              data.investmentSummary.totalReturnPercent == null
                ? ("default" as const)
                : data.investmentSummary.totalReturnPercent >= 0
                  ? ("good" as const)
                  : ("bad" as const),
          },
        ],
        tone: "emerald" as const,
      },
      {
        href: "/savings",
        icon: "🎯",
        title: t("nav.savings"),
        description: t("dashboard.savingsDesc"),
        primaryValue:
          data.savingsSummary.activeCount > 0
            ? money(data.savingsSummary.totalSaved)
            : t("dashboard.savingsEmpty"),
        secondaryValue:
          data.savingsSummary.activeCount > 0
            ? t("dashboard.savingsActive", {
                count: String(data.savingsSummary.activeCount),
                progress: String(data.savingsSummary.overallProgress),
              })
            : undefined,
        tone: "sky" as const,
      },
      {
        href: "/debts",
        icon: "💳",
        title: t("nav.debts"),
        description: t("dashboard.debtsDesc"),
        stats: [
          {
            label: t("dashboard.debtsTotal"),
            value: money(data.debtsSummary.total),
            tone: data.debtsSummary.total > 0 ? ("bad" as const) : ("default" as const),
          },
          {
            label: t("dashboard.debtsScheduled"),
            value: money(data.debtsSummary.scheduled),
          },
          {
            label: t("dashboard.debtsUnscheduled"),
            value: money(data.debtsSummary.unscheduled),
          },
        ],
        tone: "red" as const,
      },
      {
        href: "/categories",
        icon: "🏷️",
        title: t("nav.categories"),
        description: t("dashboard.categoriesDesc"),
        stats: [
          {
            label: t("dashboard.categoriesMainCount"),
            value: String(data.categoryLevelCounts.main),
          },
          {
            label: t("dashboard.categoriesSubCount"),
            value: String(data.categoryLevelCounts.sub),
          },
          {
            label: t("dashboard.categoriesSuggestedCount"),
            value: String(data.suggestedCategoryCount),
            tone: data.suggestedCategoryCount > 0 ? ("good" as const) : ("default" as const),
          },
        ],
        tone: "slate" as const,
      },
      {
        href: "/friends",
        icon: "👥",
        title: t("nav.friends"),
        description: t("dashboard.friendsDesc"),
        primaryValue:
          data.acceptedFriends > 0
            ? t("dashboard.friendsCount", { count: String(data.acceptedFriends) })
            : t("dashboard.friendsEmpty"),
        secondaryValue: data.acceptedFriends > 0 ? t("dashboard.friendsActive") : undefined,
        tone: "indigo" as const,
      },
      {
        href: "/account",
        icon: "⚙️",
        title: t("nav.account"),
        description: t("dashboard.accountDesc"),
        primaryValue: data.profile?.full_name?.trim() || t("dashboard.accountDefault"),
        secondaryValue: t("dashboard.accountCurrency", { currency: data.currency }),
        tone: "slate" as const,
      },
    ];
  }, [data, formatCurrency, maskBalance, t]);
}
