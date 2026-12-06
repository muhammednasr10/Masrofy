"use client";

import { useEffect, useState } from "react";
import Link from "@/components/router/Link";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useFormat } from "@/hooks/useFormat";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";
import { createClient } from "@/lib/supabase/client";

export default function AddonLockedPanel({ addon }: { addon: SubscriptionAddon }) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const [currency, setCurrency] = useState("EGP");

  useEffect(() => {
    let cancelled = false;

    async function loadCurrency() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      const { data } = await supabase
        .from("profiles")
        .select("currency")
        .eq("id", user.id)
        .maybeSingle();

      if (!cancelled && data?.currency) {
        setCurrency(data.currency);
      }
    }

    void loadCurrency();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-amber-100 bg-white p-6 shadow-sm">
      <p className="text-sm font-medium text-amber-800">{t("subscription.addonLockedEyebrow")}</p>
      <h1 className="mt-2 text-xl font-semibold text-slate-900">
        {addonTitle(addon, locale === "en" ? "en" : "ar")}
      </h1>
      <p className="mt-2 text-sm text-slate-600">{t("subscription.addonLockedDesc")}</p>
      <p className="mt-4 text-lg font-semibold text-emerald-800">
        {formatCurrency(addon.price, currency)}
      </p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          href="/account"
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700"
        >
          {t("subscription.addonContactSupport")}
        </Link>
        <Link
          href="/dashboard"
          className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {t("subscription.addonBackHome")}
        </Link>
      </div>
    </section>
  );
}
