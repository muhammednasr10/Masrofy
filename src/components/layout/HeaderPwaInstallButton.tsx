"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { usePwaInstallContext } from "@/components/pwa/PwaInstallContext";

export default function HeaderPwaInstallButton() {
  const t = useTranslations();
  const { installed, canInstall, platform, openPrompt } = usePwaInstallContext();

  if (installed || !canInstall) {
    return null;
  }

  const label = platform === "ios" ? t("account.pwaInstallShortIos") : t("account.pwaInstall");

  return (
    <button
      type="button"
      onClick={openPrompt}
      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-emerald-300 bg-emerald-50 text-emerald-800 shadow-sm transition hover:bg-emerald-100"
      aria-label={label}
      title={label}
    >
      <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden>
        <path
          d="M12 3v10m0 0 3.5-3.5M12 13 8.5 9.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M5 15v3.5A1.5 1.5 0 0 0 6.5 20h11a1.5 1.5 0 0 0 1.5-1.5V15"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
      </svg>
    </button>
  );
}
