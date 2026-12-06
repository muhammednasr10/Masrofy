"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { CardsGridIcon, ListRowsIcon } from "@/components/wallets/icons/WalletsToolbarIcons";
import type { WalletsView } from "@/lib/wallets/view-prefs";

type WalletsViewToggleProps = {
  view: WalletsView;
  onViewChange: (view: WalletsView) => void;
};

export default function WalletsViewToggle({ view, onViewChange }: WalletsViewToggleProps) {
  const t = useTranslations();

  return (
    <div
      role="group"
      aria-label={t("wallets.sectionTitle")}
      className="inline-flex items-center rounded-full border border-slate-200 bg-white p-1 shadow-sm"
    >
      <button
        type="button"
        onClick={() => onViewChange("cards")}
        aria-pressed={view === "cards"}
        aria-label={t("wallets.viewCards")}
        title={t("wallets.viewCards")}
        className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition ${
          view === "cards"
            ? "bg-emerald-600 text-white shadow-sm"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
        }`}
      >
        <CardsGridIcon />
        <span>{t("wallets.viewCards")}</span>
      </button>
      <button
        type="button"
        onClick={() => onViewChange("list")}
        aria-pressed={view === "list"}
        aria-label={t("wallets.viewList")}
        title={t("wallets.viewList")}
        className={`inline-flex h-10 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition ${
          view === "list"
            ? "bg-emerald-600 text-white shadow-sm"
            : "text-slate-500 hover:bg-slate-50 hover:text-slate-700"
        }`}
      >
        <ListRowsIcon />
        <span>{t("wallets.viewList")}</span>
      </button>
    </div>
  );
}
