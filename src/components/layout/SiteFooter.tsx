"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";

export default function SiteFooter() {
  const t = useTranslations();

  return (
    <footer className="border-t border-slate-200/80 bg-white/70">
      <div className="mx-auto flex max-w-7xl flex-col gap-3 px-4 py-6 text-sm text-slate-500 sm:flex-row sm:items-center sm:justify-between md:px-6">
        <p>{t("legal.footerCopy", { year: String(new Date().getFullYear()) })}</p>
        <div className="flex flex-wrap gap-4">
          <Link href="/privacy" className="transition hover:text-emerald-700">
            {t("legal.privacyTitle")}
          </Link>
          <Link href="/terms" className="transition hover:text-emerald-700">
            {t("legal.termsTitle")}
          </Link>
        </div>
      </div>
    </footer>
  );
}
