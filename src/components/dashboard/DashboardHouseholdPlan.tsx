"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { getHouseholdFriendId } from "@/lib/friends/household";

export default function DashboardHouseholdPlan() {
  const t = useTranslations();
  const partnerId = getHouseholdFriendId();

  return (
    <section className="rounded-3xl border border-sky-100 bg-sky-50/60 p-4">
      <h2 className="text-sm font-semibold text-sky-950">{t("dashboard.householdTitle")}</h2>
      <p className="mt-1 text-xs text-sky-900">
        {partnerId
          ? t("dashboard.householdSelected")
          : t("dashboard.householdSubtitle")}
      </p>
      <Link
        href="/friends"
        className="mt-3 inline-flex rounded-full bg-sky-700 px-3 py-1.5 text-xs font-medium text-white hover:bg-sky-800"
      >
        {t("dashboard.householdAction")}
      </Link>
    </section>
  );
}
