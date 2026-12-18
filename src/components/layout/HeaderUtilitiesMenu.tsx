"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";

type HeaderUtilitiesMenuProps = {
  children: ReactNode;
};

/** Groups language / notifications / PWA / alerts into one control on small screens. */
export default function HeaderUtilitiesMenu({ children }: HeaderUtilitiesMenuProps) {
  const t = useTranslations();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    function handleClickOutside(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative md:contents">
      <button
        type="button"
        onClick={() => setOpen((current) => !current)}
        className="inline-flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 text-slate-600 transition hover:bg-slate-50 md:hidden"
        aria-expanded={open}
        aria-label={t("common.utilities")}
        title={t("common.utilities")}
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
          <circle cx="12" cy="5" r="1.6" fill="currentColor" />
          <circle cx="12" cy="12" r="1.6" fill="currentColor" />
          <circle cx="12" cy="19" r="1.6" fill="currentColor" />
        </svg>
      </button>

      <div
        className={`${
          open
            ? "absolute end-0 top-12 z-50 flex min-w-[12rem] flex-col gap-2 rounded-2xl border border-slate-200 bg-white p-3 shadow-lg"
            : "hidden"
        } md:!static md:!flex md:!min-w-0 md:!flex-row md:!items-center md:!gap-1.5 md:!border-0 md:!bg-transparent md:!p-0 md:!shadow-none sm:md:gap-2`}
      >
        {children}
      </div>
    </div>
  );
}
