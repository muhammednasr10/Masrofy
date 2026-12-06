"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";

export default function AccountLegalSection() {
  const t = useTranslations();

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{t("account.legalTitle")}</h3>
      <p className="mt-2 text-sm text-slate-500">{t("account.legalSubtitle")}</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <Link
          href="/privacy"
          className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {t("account.privacy")}
        </Link>
        <Link
          href="/terms"
          className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
        >
          {t("account.terms")}
        </Link>
      </div>
    </section>
  );
}
