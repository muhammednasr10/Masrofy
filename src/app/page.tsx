"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import SiteFooter from "@/components/layout/SiteFooter";

export default function Home() {
  const t = useTranslations();

  return (
    <div className="min-h-full w-full overflow-x-hidden bg-gradient-to-b from-emerald-100 via-white to-slate-50">
      <main className="mx-auto flex min-h-full w-full min-w-0 max-w-5xl flex-col justify-center px-4 py-16">
        <section className="max-w-2xl">
          <p className="text-sm font-medium text-emerald-700">{t("landing.brand")}</p>
          <h1 className="mt-3 text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl">
            {t("landing.title")}
          </h1>
          <p className="mt-4 text-lg leading-8 text-slate-600">{t("landing.subtitle")}</p>

          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/register"
              className="rounded-2xl bg-emerald-600 px-6 py-3 font-medium text-white transition hover:bg-emerald-700"
            >
              {t("landing.ctaStart")}
            </Link>
            <Link
              href="/login"
              className="rounded-2xl border border-emerald-200 bg-white px-6 py-3 font-medium text-emerald-700 transition hover:bg-emerald-50"
            >
              {t("landing.ctaLogin")}
            </Link>
          </div>
        </section>

        <section className="mt-16 grid gap-4 md:grid-cols-3">
          <FeatureCard
            title={t("landing.featureQuickTitle")}
            description={t("landing.featureQuickDesc")}
          />
          <FeatureCard
            title={t("landing.featureCategoriesTitle")}
            description={t("landing.featureCategoriesDesc")}
          />
          <FeatureCard
            title={t("landing.featureSummaryTitle")}
            description={t("landing.featureSummaryDesc")}
          />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function FeatureCard({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <article className="rounded-3xl border border-white bg-white/80 p-6 shadow-sm backdrop-blur">
      <h2 className="text-lg font-semibold text-slate-900">{title}</h2>
      <p className="mt-2 text-sm leading-7 text-slate-600">{description}</p>
    </article>
  );
}
