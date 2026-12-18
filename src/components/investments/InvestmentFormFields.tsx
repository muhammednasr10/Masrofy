"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import InvestmentAppearanceFields from "@/components/investments/InvestmentAppearanceFields";
import InvestmentFixedReturnFields from "@/components/investments/InvestmentFixedReturnFields";
import InvestmentGoldFields from "@/components/investments/InvestmentGoldFields";
import { useInvestmentGoldQuote } from "@/hooks/useInvestmentGoldQuote";
import {
  investmentTypeOptions,
  investmentUnitOptions,
} from "@/lib/constants/investment-options";
import { goldUnitLabel } from "@/lib/investments/gold-price";
import type { InvestmentFormState } from "@/lib/investments/form";
import { patchInvestmentForm as patchForm } from "@/lib/investments/form";
import type { InvestmentType } from "@/lib/types/database";

export type { InvestmentFormState } from "@/lib/investments/form";
export { buildInvestmentPayload, emptyInvestmentForm, investmentToForm } from "@/lib/investments/form";

export default function InvestmentFormFields({
  form,
  onChange,
  idPrefix,
}: {
  form: InvestmentFormState;
  onChange: (next: InvestmentFormState) => void;
  idPrefix: string;
}) {
  const t = useTranslations();
  const isGold = form.investmentType === "gold";
  const { goldQuote, goldPriceLoading, goldPriceError, applyGoldFields } = useInvestmentGoldQuote(
    form,
    onChange,
    isGold,
  );

  return (
    <>
      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("investments.nameLabel")}</span>
        <input
          id={`${idPrefix}-name`}
          type="text"
          required
          value={form.name}
          onChange={(event) => onChange(patchForm(form, { name: event.target.value }))}
          placeholder={
            isGold ? t("investments.namePlaceholderGold") : t("investments.namePlaceholderOther")
          }
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("investments.typeLabel")}</span>
        <select
          id={`${idPrefix}-type`}
          value={form.investmentType}
          onChange={(event) => {
            const nextType = event.target.value as InvestmentType;

            if (nextType === "gold") {
              applyGoldFields({
                investmentType: "gold",
                icon: "🪙",
                color: "#eab308",
                unitLabel: goldUnitLabel(form.goldKarat),
              });
              return;
            }

            onChange(
              patchForm(form, {
                investmentType: nextType,
                unitLabel: form.unitLabel.startsWith("عيار") ? "" : form.unitLabel,
              }),
            );
          }}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        >
          {investmentTypeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {t(option.labelKey)}
            </option>
          ))}
        </select>
      </label>

      {isGold ? (
        <InvestmentGoldFields
          form={form}
          idPrefix={idPrefix}
          goldQuote={goldQuote}
          goldPriceLoading={goldPriceLoading}
          goldPriceError={goldPriceError}
          onApplyGoldFields={applyGoldFields}
        />
      ) : (
        <label className="flex items-start gap-3 rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3">
          <input
            id={`${idPrefix}-fixed-return`}
            type="checkbox"
            checked={form.isFixedReturn}
            onChange={(event) =>
              onChange(
                patchForm(form, {
                  isFixedReturn: event.target.checked,
                  fixedReturnPercent: event.target.checked ? form.fixedReturnPercent : "",
                  collectionPeriod: event.target.checked ? form.collectionPeriod : "annual",
                  collectionDate: event.target.checked ? form.collectionDate : "",
                }),
              )
            }
            className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600"
          />
          <span>
            <span className="block text-sm font-medium text-slate-800">
              {t("investments.fixedReturnToggle")}
            </span>
            <span className="mt-1 block text-xs text-slate-600">
              {t("investments.fixedReturnHint")}
            </span>
          </span>
        </label>
      )}

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("investments.costBasisLabel")}</span>
        <input
          id={`${idPrefix}-cost`}
          type="number"
          min="0"
          step="0.01"
          value={form.costBasis}
          onChange={(event) => onChange(patchForm(form, { costBasis: event.target.value }))}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
        {isGold ? (
          <p className="text-xs text-slate-500">{t("investments.costBasisGoldHint")}</p>
        ) : null}
      </label>

      {form.isFixedReturn ? (
        <InvestmentFixedReturnFields form={form} idPrefix={idPrefix} onChange={onChange} />
      ) : (
        <div className="rounded-2xl border border-slate-100 bg-slate-50 px-4 py-3 text-sm text-slate-600">
          {t("investments.variableValueHint")}
        </div>
      )}

      {!form.isFixedReturn && !isGold ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {t("investments.quantityOptional")}
            </span>
            <input
              id={`${idPrefix}-quantity`}
              type="number"
              min="0"
              step="0.000001"
              value={form.quantity}
              onChange={(event) => onChange(patchForm(form, { quantity: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">
              {t("investments.unitOptional")}
            </span>
            <select
              id={`${idPrefix}-unit`}
              value={form.unitLabel}
              onChange={(event) => onChange(patchForm(form, { unitLabel: event.target.value }))}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            >
              <option value="">{t("investments.unitNone")}</option>
              {investmentUnitOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {t(option.labelKey)}
                </option>
              ))}
            </select>
          </label>
        </div>
      ) : null}

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("investments.notesOptional")}</span>
        <input
          id={`${idPrefix}-notes`}
          type="text"
          value={form.notes}
          onChange={(event) => onChange(patchForm(form, { notes: event.target.value }))}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>

      <InvestmentAppearanceFields form={form} idPrefix={idPrefix} onChange={onChange} />
    </>
  );
}
