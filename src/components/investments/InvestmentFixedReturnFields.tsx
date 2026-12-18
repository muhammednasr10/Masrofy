"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { collectionPeriodOptions } from "@/lib/constants/investment-options";
import type { InvestmentFormState } from "@/lib/investments/form";
import { patchInvestmentForm as patchForm } from "@/lib/investments/form";
import {
  getCollectionDateLabel,
  getExpectedProfitLabel,
  getFixedReturnPercentLabel,
  getFixedProfitAmountFromForm,
} from "@/lib/investments/utils";
import type { CollectionPeriod } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";

export default function InvestmentFixedReturnFields({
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
      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">
          {t("investments.collectionPeriodLabel")}
        </span>
        <select
          id={`${idPrefix}-collection-period`}
          value={form.collectionPeriod}
          onChange={(event) =>
            onChange(
              patchForm(form, {
                collectionPeriod: event.target.value as CollectionPeriod,
              }),
            )
          }
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        >
          {collectionPeriodOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>
      </label>

      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t(getFixedReturnPercentLabel(form.collectionPeriod))}
          </span>
          <input
            id={`${idPrefix}-fixed-return-percent`}
            type="number"
            min="0"
            step="0.01"
            required
            value={form.fixedReturnPercent}
            onChange={(event) =>
              onChange(patchForm(form, { fixedReturnPercent: event.target.value }))
            }
            placeholder={
              form.collectionPeriod === "monthly"
                ? t("investments.percentPlaceholderMonthly")
                : t("investments.percentPlaceholderAnnual")
            }
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
          {form.fixedReturnPercent.trim() && form.costBasis.trim() ? (
            <p className="text-xs text-amber-700">
              {t(getExpectedProfitLabel(form.collectionPeriod))}:{" "}
              {formatCurrency(
                getFixedProfitAmountFromForm(form.costBasis, form.fixedReturnPercent),
              )}
            </p>
          ) : null}
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t(getCollectionDateLabel(form.collectionPeriod))}
          </span>
          <input
            id={`${idPrefix}-collection-date`}
            type="date"
            required
            value={form.collectionDate}
            onChange={(event) =>
              onChange(patchForm(form, { collectionDate: event.target.value }))
            }
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>
      </div>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">
          {t("investments.maturityValueLabel")}
        </span>
        <input
          id={`${idPrefix}-value`}
          type="number"
          min="0"
          step="0.01"
          value={form.currentValue}
          readOnly
          className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-slate-700 outline-none"
        />
        <p className="text-xs text-slate-500">
          {form.collectionPeriod === "monthly"
            ? t("investments.maturityValueHintMonth")
            : t("investments.maturityValueHintYear")}
        </p>
      </label>
    </>
  );
}
