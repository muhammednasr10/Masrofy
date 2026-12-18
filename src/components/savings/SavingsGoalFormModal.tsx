"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import ModalShell from "@/components/ui/ModalShell";
import type { SavingsGoalFormState } from "@/lib/savings/form";
import { FormEvent } from "react";

type SavingsGoalFormModalProps = {
  title: string;
  form: SavingsGoalFormState;
  submitting: boolean;
  onChange: (next: SavingsGoalFormState) => void;
  onSubmit: (event: FormEvent<HTMLFormElement>) => void;
  onClose: () => void;
};

export default function SavingsGoalFormModal({
  title,
  form,
  submitting,
  onChange,
  onSubmit,
  onClose,
}: SavingsGoalFormModalProps) {
  const t = useTranslations();

  return (
    <ModalShell onClose={onClose} maxWidthClassName="sm:max-w-lg">
      <div className="flex items-start justify-between gap-4">
        <h2 className="text-xl font-semibold text-slate-900">{title}</h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-full px-3 py-1 text-sm text-slate-500 transition hover:bg-slate-100"
        >
          {t("savings.close")}
        </button>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        <div className="grid gap-3 sm:grid-cols-[72px_1fr]">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("savings.icon")}</span>
            <input
              type="text"
              value={form.icon}
              onChange={(event) => onChange({ ...form, icon: event.target.value })}
              className="w-full rounded-2xl border border-slate-200 px-3 py-3 text-center outline-none focus:border-emerald-500"
            />
          </label>
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("savings.name")}</span>
            <input
              type="text"
              required
              value={form.name}
              onChange={(event) => onChange({ ...form, name: event.target.value })}
              placeholder={t("savings.namePlaceholder")}
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            />
          </label>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("savings.targetAmount")}</span>
          <input
            type="number"
            min="1"
            step="0.01"
            required
            value={form.targetAmount}
            onChange={(event) => onChange({ ...form, targetAmount: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("savings.currentAmount")}</span>
          <input
            type="number"
            min="0"
            step="0.01"
            value={form.currentAmount}
            onChange={(event) => onChange({ ...form, currentAmount: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("savings.targetDate")}</span>
          <input
            type="date"
            value={form.targetDate}
            onChange={(event) => onChange({ ...form, targetDate: event.target.value })}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("savings.notes")}</span>
          <input
            type="text"
            value={form.notes}
            onChange={(event) => onChange({ ...form, notes: event.target.value })}
            placeholder={t("savings.optional")}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting ? t("savings.saving") : t("savings.saveGoal")}
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-600 transition hover:bg-slate-50"
          >
            {t("common.cancel")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
