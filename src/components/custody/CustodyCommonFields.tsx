"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { CustodyFormState } from "@/lib/custody/form-state";

export default function CustodyCommonFields({
  form,
  hint,
  submitting,
  onChange,
  onClose,
}: {
  form: CustodyFormState;
  hint: string;
  submitting: boolean;
  onChange: (form: CustodyFormState) => void;
  onClose: () => void;
}) {
  const t = useTranslations();

  return (
    <>
      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("custody.amount")}</span>
        <input
          type="number"
          min="0.01"
          step="0.01"
          required
          value={form.amount}
          onChange={(event) => onChange({ ...form, amount: event.target.value })}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("custody.date")}</span>
        <input
          type="date"
          required
          value={form.movementDate}
          onChange={(event) => onChange({ ...form, movementDate: event.target.value })}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>

      <label className="block space-y-2">
        <span className="text-sm font-medium text-slate-700">{t("custody.note")}</span>
        <input
          type="text"
          value={form.note}
          onChange={(event) => onChange({ ...form, note: event.target.value })}
          placeholder={t("common.optional")}
          className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
        />
      </label>

      <div className="rounded-2xl border border-amber-100 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        {hint}
      </div>

      <div className="flex flex-wrap gap-3 pt-2">
        <button
          type="submit"
          disabled={submitting}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {submitting ? t("custody.saving") : t("custody.submit")}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
        >
          {t("common.cancel")}
        </button>
      </div>
    </>
  );
}
