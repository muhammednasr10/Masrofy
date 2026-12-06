import type { BuildHubCardsInput } from "@/lib/dashboard/hub-cards/build-input";
import { hubTourTarget, type DashboardHubCard } from "@/lib/dashboard/hub-cards/types";

export function buildInvestmentsCard({ data, t, money }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/investments",
    icon: "📈",
    title: t("nav.investments"),
    description: t("dashboard.investmentsDesc"),
    tourTarget: hubTourTarget("/investments"),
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
            ? "default"
            : data.investmentSummary.totalReturnPercent >= 0
              ? "good"
              : "bad",
      },
    ],
    tone: "emerald",
  };
}

export function buildSavingsCard({ data, t, money }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/savings",
    icon: "🎯",
    title: t("nav.savings"),
    description: t("dashboard.savingsDesc"),
    tourTarget: hubTourTarget("/savings"),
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
    tone: "sky",
  };
}

export function buildDebtsCard({ data, t, money }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/debts",
    icon: "💳",
    title: t("nav.debts"),
    description: t("dashboard.debtsDesc"),
    tourTarget: hubTourTarget("/debts"),
    stats: [
      {
        label: t("dashboard.debtsTotal"),
        value: money(data.debtsSummary.total),
        tone: data.debtsSummary.total > 0 ? "bad" : "default",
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
    tone: "red",
  };
}

export function buildFriendsCard({ data, t }: BuildHubCardsInput): DashboardHubCard {
  return {
    href: "/friends",
    icon: "👥",
    title: t("nav.friends"),
    description: t("dashboard.friendsDesc"),
    tourTarget: hubTourTarget("/friends"),
    primaryValue:
      data.acceptedFriends > 0
        ? t("dashboard.friendsCount", { count: String(data.acceptedFriends) })
        : t("dashboard.friendsEmpty"),
    secondaryValue: data.acceptedFriends > 0 ? t("dashboard.friendsActive") : undefined,
    tone: "indigo",
  };
}
