"use client";

import { LOCALES, localeLabels, type Locale } from "@/i18n/config";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";

type LanguageSwitcherProps = {
  onChanged?: (locale: Locale) => void;
  persistProfile?: boolean;
  compact?: boolean;
  /** Single header icon that toggles AR ↔ EN. */
  iconOnly?: boolean;
};

function GlobeIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden>
      <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.8" />
      <path
        d="M3.5 12h17M12 3c2.5 2.6 3.8 5.7 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.7-3.8-9s1.3-6.4 3.8-9Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function LanguageSwitcher({
  onChanged,
  persistProfile = false,
  compact = false,
  iconOnly = false,
}: LanguageSwitcherProps) {
  const { locale, setLocale } = useLocale();
  const t = useTranslations();

  async function handleChange(nextLocale: Locale) {
    await setLocale(nextLocale, { persistProfile });
    onChanged?.(nextLocale);
  }

  if (iconOnly) {
    const nextLocale: Locale = locale === "ar" ? "en" : "ar";
    const label = `${t("common.language")}: ${localeLabels[nextLocale]}`;

    return (
      <button
        type="button"
        onClick={() => void handleChange(nextLocale)}
        className="relative flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200 text-slate-700 transition hover:bg-slate-50"
        aria-label={label}
        title={label}
      >
        <GlobeIcon className="h-5 w-5" />
        <span className="absolute -bottom-0.5 -end-0.5 rounded-md bg-emerald-600 px-1 text-[9px] font-bold leading-4 text-white">
          {locale.toUpperCase()}
        </span>
      </button>
    );
  }

  if (compact) {
    return (
      <div className="inline-flex rounded-2xl border border-slate-200 p-1">
        {LOCALES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => handleChange(item)}
            className={`min-h-9 rounded-xl px-2 py-1.5 text-[11px] font-medium transition sm:px-3 sm:text-xs ${
              locale === item
                ? "bg-emerald-600 text-white"
                : "text-slate-600 hover:bg-slate-50"
            }`}
          >
            {item.toUpperCase()}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-2">
      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("common.language")}</span>
        <select
          value={locale}
          onChange={(event) => handleChange(event.target.value as Locale)}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        >
          {LOCALES.map((item) => (
            <option key={item} value={item}>
              {localeLabels[item]}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}
