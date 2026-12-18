"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { GOLD_KARATS, type GoldKarat, type GoldPriceQuote } from "@/lib/investments/gold-price";
import type { InvestmentFormState } from "@/lib/investments/form";
import { formatCurrency } from "@/lib/utils/format";

export default function InvestmentGoldFields({
  form,
  idPrefix,
  goldQuote,
  goldPriceLoading,
  goldPriceError,
  onApplyGoldFields,
}: {
  form: InvestmentFormState;
  idPrefix: string;
  goldQuote: GoldPriceQuote | null;
  goldPriceLoading: boolean;
  goldPriceError: string | null;
  onApplyGoldFields: (patch: Partial<InvestmentFormState>) => void;
}) {
  const t = useTranslations();

  return (
    <div className="space-y-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("investments.karatLabel")}</span>
          <select
            id={`${idPrefix}-gold-karat`}
            value={form.goldKarat}
            onChange={(event) =>
              onApplyGoldFields({ goldKarat: Number(event.target.value) as GoldKarat })
            }
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
          >
            {GOLD_KARATS.map((karat) => (
              <option key={karat} value={karat}>
                {t("investments.karatOption", { karat: String(karat) })}
              </option>
            ))}
          </select>
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("investments.gramsLabel")}</span>
          <input
            id={`${idPrefix}-gold-grams`}
            type="number"
            min="0.001"
            step="0.001"
            required
            value={form.quantity}
            onChange={(event) => onApplyGoldFields({ quantity: event.target.value })}
            placeholder={t("investments.gramsPlaceholder")}
            className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>
      </div>

      {goldPriceLoading ? (
        <p className="text-sm text-slate-600">{t("investments.fetchingGoldPrice")}</p>
      ) : goldPriceError ? (
        <p className="text-sm text-red-600">
          {goldPriceError.startsWith("investments.") ? t(goldPriceError) : goldPriceError}
        </p>
      ) : goldQuote ? (
        <p className="text-sm text-amber-900">
          {t("investments.goldGramPrice", { karat: String(form.goldKarat) })}{" "}
          <span className="font-semibold">{formatCurrency(goldQuote.prices[form.goldKarat])}</span>
          <span className="mt-1 block text-xs text-amber-800/80">
            {t("investments.goldPriceAutoHint")}
          </span>
        </p>
      ) : null}
    </div>
  );
}
