"use client";

import Link from "@/components/router/Link";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddonAccess } from "@/hooks/useAddonAccess";

export default function GuideFeatureHints() {
  const t = useTranslations();
  const { featureHints, loading } = useAddonAccess();

  if (loading || featureHints.length === 0) {
    return null;
  }

  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold text-slate-900">{t("guide.features.title")}</h2>
        <p className="mt-1 text-sm text-slate-500">{t("guide.features.subtitle")}</p>
      </div>

      <ul className="grid gap-3 sm:grid-cols-2">
        {featureHints.map((feature) => (
          <li
            key={feature.id}
            className="rounded-3xl border border-slate-100 bg-white p-4 shadow-sm"
          >
            <h3 className="text-sm font-semibold text-slate-900">
              {t(`guide.features.items.${feature.id}.title`)}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {t(`guide.features.items.${feature.id}.body`)}
            </p>
            <Link
              href={feature.href}
              className="mt-3 inline-flex text-sm font-medium text-emerald-700 transition hover:text-emerald-800"
            >
              {t("guide.features.open")}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
