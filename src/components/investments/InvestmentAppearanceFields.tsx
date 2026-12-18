"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  investmentColorOptions,
  investmentIconOptions,
} from "@/lib/constants/investment-options";
import type { InvestmentFormState } from "@/lib/investments/form";
import { patchInvestmentForm as patchForm } from "@/lib/investments/form";

export default function InvestmentAppearanceFields({
  form,
  idPrefix,
  onChange,
}: {
  form: InvestmentFormState;
  idPrefix: string;
  onChange: (next: InvestmentFormState) => void;
}) {
  const t = useTranslations();

  return (
    <>
      <div className="space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("investments.iconLabel")}</span>
        <div className="grid grid-cols-8 gap-2 sm:grid-cols-12">
          {investmentIconOptions.map((option) => (
            <button
              key={`${idPrefix}-${option}`}
              type="button"
              onClick={() => onChange(patchForm(form, { icon: option }))}
              className={`flex h-10 items-center justify-center rounded-xl text-lg ${
                form.icon === option ? "bg-emerald-100 ring-2 ring-emerald-500" : "bg-slate-50"
              }`}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("investments.colorLabel")}</span>
        <div className="flex flex-wrap gap-2">
          {investmentColorOptions.map((option) => (
            <button
              key={`${idPrefix}-${option}`}
              type="button"
              onClick={() => onChange(patchForm(form, { color: option }))}
              className={`h-8 w-8 rounded-full border-2 ${
                form.color === option ? "border-slate-900" : "border-white"
              }`}
              style={{ backgroundColor: option }}
              aria-label={option}
            />
          ))}
        </div>
      </div>
    </>
  );
}
