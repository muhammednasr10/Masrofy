"use client";

import DashboardHubCard from "@/components/dashboard/DashboardHubCard";
import DashboardSpendLeft from "@/components/dashboard/DashboardSpendLeft";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useDashboardHubCards } from "@/hooks/useDashboardHubCards";
import type { DashboardData } from "@/lib/dashboard";

export default function DashboardView({ data }: { data: DashboardData }) {
  const t = useTranslations();
  const cards = useDashboardHubCards(data);
  const greetingName = data.profile?.full_name?.trim();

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

      <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <DashboardHubCard key={card.href} {...card} />
        ))}
      </section>
    </div>
  );
}
