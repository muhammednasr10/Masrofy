"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";

export default function ReorderButton({
  direction,
  disabled,
  onClick,
}: {
  direction: "up" | "down";
  disabled: boolean;
  onClick: () => void;
}) {
  const t = useTranslations();

  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 disabled:opacity-30"
      aria-label={direction === "up" ? t("common.moveUpAria") : t("common.moveDownAria")}
    >
      {direction === "up" ? "↑" : "↓"}
    </button>
  );
}
