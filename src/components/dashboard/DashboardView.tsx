"use client";

import { useMemo, useState } from "react";
import DashboardHabitSuggestions from "@/components/dashboard/DashboardHabitSuggestions";
import DashboardHubCard from "@/components/dashboard/DashboardHubCard";
import DashboardSpendLeft from "@/components/dashboard/DashboardSpendLeft";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useDashboardHubCards } from "@/hooks/useDashboardHubCards";
import {
  CORE_HUB_HREFS,
  readHubShowMorePreference,
  SECONDARY_HUB_HREFS,
  shouldAutoExpandSecondaryHub,
  writeHubShowMorePreference,
} from "@/lib/dashboard/hub-visibility";
import type { DashboardData } from "@/lib/dashboard";

export default function DashboardView({ data }: { data: DashboardData }) {
  const t = useTranslations();
  const cards = useDashboardHubCards(data);
  const greetingName = data.profile?.full_name?.trim();
  const autoExpand = shouldAutoExpandSecondaryHub(data.transactionCount ?? data.monthTransactions?.length ?? 0);
  const [showMore, setShowMore] = useState(() => autoExpand || readHubShowMorePreference());

  const { primaryCards, secondaryCards } = useMemo(() => {
    const primary = cards.filter((card) => CORE_HUB_HREFS.has(card.href));
    const secondary = cards.filter((card) => SECONDARY_HUB_HREFS.has(card.href));
    return { primaryCards: primary, secondaryCards: secondary };
  }, [cards]);

  const visibleCards = showMore ? [...primaryCards, ...secondaryCards] : primaryCards;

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
      <DashboardHabitSuggestions data={data} />

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {visibleCards.map((card) => (
          <DashboardHubCard key={card.href} {...card} />
        ))}
      </section>

      {secondaryCards.length > 0 ? (
        <div className="flex justify-center">
          <button
            type="button"
            onClick={() => {
              const next = !showMore;
              setShowMore(next);
              writeHubShowMorePreference(next);
            }}
            className="rounded-full border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {showMore ? t("dashboard.hubShowLess") : t("dashboard.hubShowMore")}
          </button>
        </div>
      ) : null}
    </div>
  );
}
