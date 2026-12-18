"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";

type CategorySubCountBadgesProps = {
  directCount: number;
  totalCount: number;
};

export default function CategorySubCountBadges({
  directCount,
  totalCount,
}: CategorySubCountBadgesProps) {
  const t = useTranslations();
  const hasDirect = directCount > 0;
  const hasTotal = totalCount > 0;
  const showTotal = totalCount !== directCount;

  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={`min-w-[1.5rem] rounded-lg px-2.5 py-1 text-center text-sm font-semibold tabular-nums ${
          hasDirect ? "bg-emerald-50 text-emerald-700" : "bg-slate-50 text-slate-400"
        }`}
        title={t("categories.directChildCount", { count: String(directCount) })}
      >
        {directCount}
      </span>
      {showTotal ? (
        <span
          className={`min-w-[1.15rem] rounded-md px-1.5 py-0.5 text-center text-[10px] font-medium tabular-nums ${
            hasTotal ? "bg-slate-100 text-slate-600" : "bg-slate-50 text-slate-400"
          }`}
          title={t("categories.totalChildCount", { count: String(totalCount) })}
        >
          {totalCount}
        </span>
      ) : null}
    </span>
  );
}