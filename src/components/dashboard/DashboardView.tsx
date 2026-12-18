"use client";

import { useState } from "react";
import DashboardHabitSuggestions from "@/components/dashboard/DashboardHabitSuggestions";
import DashboardHouseholdPlan from "@/components/dashboard/DashboardHouseholdPlan";
import DashboardHubCard from "@/components/dashboard/DashboardHubCard";
import DashboardSpendLeft from "@/components/dashboard/DashboardSpendLeft";
import DashboardSurplusSavings from "@/components/dashboard/DashboardSurplusSavings";
import DashboardWeeklyDigest from "@/components/dashboard/DashboardWeeklyDigest";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useDashboardHubCards } from "@/hooks/useDashboardHubCards";
import { useDashboardHubVisibility } from "@/hooks/useDashboardHubVisibility";
import type { DashboardData } from "@/lib/dashboard";
import {
  readDashboardShowInsights,
  shouldShowDashboardInsights,
  writeDashboardShowInsights,
} from "@/lib/dashboard/insights-disclosure";

export default function DashboardView({ data }: { data: DashboardData }) {
  const t = useTranslations();
  const cards = useDashboardHubCards(data);
  const greetingName = data.profile?.full_name?.trim();
  const hub = useDashboardHubVisibility(
    cards,
    data.transactionCount ?? data.monthTransactions?.length ?? 0,
  );
  const [showInsights, setShowInsights] = useState(() => readDashboardShowInsights());
  const insightsVisible = shouldShowDashboardInsights(showInsights);

  return (
    <div className="space-y-5">
      <div data-tour="dashboard-hub" className="space-y-1">
        <h1 className="text-xl font-semibold text-slate-900 sm:text-2xl">
          {greetingName
            ? t("dashboard.hubHelloName", { name: greetingName })
            : t("dashboard.hubHello")}
        </h1>
        <p className="text-sm text-slate-500">
          {t("dashboard.hubSubtitle", { month: data.monthLabel })}
        </p>
      </div>

      <DashboardSpendLeft data={data} />

      {insightsVisible ? (
        <div className="space-y-5">
          <DashboardSurplusSavings data={data} />
          <DashboardWeeklyDigest data={data} />
          <DashboardHouseholdPlan />
          <DashboardHabitSuggestions data={data} />
          <div className="flex justify-center">
            <button
              type="button"
              onClick={() => {
                setShowInsights(false);
                writeDashboardShowInsights(false);
              }}
              className="rounded-full px-4 py-2 text-sm text-slate-500 transition hover:bg-slate-100"
            >
              {t("dashboard.hideInsights")}
            </button>
          </div>
        </div>
      ) : (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              setShowInsights(true);
              writeDashboardShowInsights(true);
            }}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {t("dashboard.showInsights")}
          </button>
        </div>
      )}

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {hub.visibleCards.map((card) => (
          <DashboardHubCard key={card.href} {...card} />
        ))}
      </section>

      {hub.secondaryCards.length > 0 ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={hub.toggleShowMore}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {hub.showMore ? t("dashboard.hubShowLess") : t("dashboard.hubShowMore")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
