import type { BuildHubCardsInput } from "@/lib/dashboard/hub-cards/build-input";
import {
  hubTourTarget,
  type DashboardHubCard,
  type DashboardHubStat,
} from "@/lib/dashboard/hub-cards/types";
import { getSpendDailyAverages } from "@/lib/dashboard/spend-averages";
import { getMonthSpendLeft } from "@/lib/dashboard/spend-left";

export function buildPlanCard({ data, t, money }: BuildHubCardsInput): DashboardHubCard {
  const spend = getMonthSpendLeft(data.planComparison);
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

  return {
    href: "/plan",
    icon: "📋",
    title: t("nav.plan"),
    description: t("dashboard.planDesc"),
    primaryValue: data.planComparison.hasPlan ? undefined : t("dashboard.planNoPlanValue"),
    secondaryValue: data.planComparison.hasPlan ? undefined : t("dashboard.planNoPlan"),
    stats: planStats,
    tone: "amber",
    tourTarget: hubTourTarget("/plan"),
  };
}

export function buildExpensesCard({ data, t, money }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/expenses",
    icon: "🧾",
    title: t("nav.expenses"),
    description: t("dashboard.expensesDesc"),
    stats: [
      {
        label: t("dashboard.incomeTitle"),
        value: money(data.summary.totalIncome),
        tone: "good",
      },
      {
        label: t("dashboard.expensesTitle"),
        value: money(data.summary.totalExpenses),
        tone: "bad",
      },
      {
        label: t("dashboard.netMonthTitle"),
        value: money(data.summary.balance),
        tone: data.summary.balance >= 0 ? "good" : "bad",
      },
    ],
    tone: "sky",
    tourTarget: hubTourTarget("/expenses"),
  };
}

export function buildWalletsCard({ data, t }: BuildHubCardsInput): DashboardHubCard {
  return {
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
    tone: "emerald",
    tourTarget: hubTourTarget("/wallets"),
  };
}

export function buildReportsCard({ data, t, money }: BuildHubCardsInput): DashboardHubCard {
  const spendAverages = getSpendDailyAverages(data.planComparison);

  return {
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
            ? "bad"
            : "good"
          : "default",
      },
    ],
    tone: "indigo",
    tourTarget: hubTourTarget("/reports"),
  };
}

export function buildCategoriesCard({ data, t }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/categories",
    icon: "🏷️",
    title: t("nav.categories"),
    description: t("dashboard.categoriesDesc"),
    tourTarget: hubTourTarget("/categories"),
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
        tone: data.suggestedCategoryCount > 0 ? "good" : "default",
      },
    ],
    tone: "slate",
  };
}

export function buildAccountCard({ data, t }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/account",
    icon: "⚙️",
    title: t("nav.account"),
    description: t("dashboard.accountDesc"),
    tourTarget: hubTourTarget("/account"),
    primaryValue: data.profile?.full_name?.trim() || t("dashboard.accountDefault"),
    secondaryValue: t("dashboard.accountCurrency", { currency: data.currency }),
    tone: "slate",
  };
}
