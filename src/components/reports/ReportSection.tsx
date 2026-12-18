"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { shouldExpandReportDetails } from "@/lib/reports/mobile-summary";

type ReportSectionProps = {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
  /** On compact viewports, hide the body until the user expands. */
  summaryFirst?: boolean;
};

export default function ReportSection({
  id,
  title,
  description,
  children,
  summaryFirst = false,
}: ReportSectionProps) {
  const t = useTranslations();
  const [isCompact, setIsCompact] = useState(false);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const media = window.matchMedia("(max-width: 767px)");
    const sync = () => setIsCompact(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  const showBody = !summaryFirst || shouldExpandReportDetails(isCompact, expanded);

  return (
    <section
      id={id}
      className="scroll-mt-24 rounded-3xl border border-white bg-white p-4 shadow-sm sm:p-6"
    >
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
          <p className="mt-1 text-sm text-slate-500">{description}</p>
        </div>
        {summaryFirst && isCompact ? (
          <button
            type="button"
            onClick={() => setExpanded((current) => !current)}
            className="shrink-0 rounded-full border border-slate-200 bg-white px-3 py-1.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {showBody ? t("reports.hideDetails") : t("reports.showDetails")}
          </button>
        ) : null}
      </div>
      {showBody ? children : null}
    </section>
  );
}
