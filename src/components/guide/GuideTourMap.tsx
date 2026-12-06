"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddonAccess } from "@/hooks/useAddonAccess";

export default function GuideTourMap() {
  const t = useTranslations();
  const { tourPageGroups, loading } = useAddonAccess();

  if (loading) {
    return null;
  }

  if (tourPageGroups.length === 0) {
    return null;
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6">
      <h2 className="text-lg font-semibold text-slate-900">{t("guide.tourMap.title")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("guide.tourMap.subtitle")}</p>

      <ol className="mt-5 space-y-3">
        {tourPageGroups.map((group, index) => (
          <li
            key={group.id}
            className="flex items-start gap-3 rounded-2xl border border-slate-100 bg-slate-50/80 px-4 py-3"
          >
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-600 text-sm font-semibold text-white">
              {index + 1}
            </span>
            <div className="min-w-0">
              <p className="font-medium text-slate-900">{t(`guide.tourMap.pages.${group.id}`)}</p>
              <p className="mt-0.5 text-xs text-slate-500">
                {t("guide.tourMap.highlights", { count: String(group.stepIds.length) })}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
