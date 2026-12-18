"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  UNLOCK_PAYMENT_METHODS,
  type UnlockPaymentMethod,
} from "@/lib/subscriptions/payment-methods";

type AddonUnlockPaymentFieldsProps = {
  lang: "ar" | "en";
  paymentMethod: UnlockPaymentMethod;
  paymentReference: string;
  paymentNote: string;
  onPaymentMethodChange: (method: UnlockPaymentMethod) => void;
  onPaymentReferenceChange: (value: string) => void;
  onPaymentNoteChange: (value: string) => void;
};

export default function AddonUnlockPaymentFields({
  lang,
  paymentMethod,
  paymentReference,
  paymentNote,
  onPaymentMethodChange,
  onPaymentReferenceChange,
  onPaymentNoteChange,
}: AddonUnlockPaymentFieldsProps) {
  const t = useTranslations();

  return (
    <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
      <p className="text-sm font-medium text-slate-800">{t("subscription.paymentTitle")}</p>
      <p className="text-xs text-slate-500">{t("subscription.paymentHint")}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        {UNLOCK_PAYMENT_METHODS.map((method) => (
          <button
            key={method.id}
            type="button"
            onClick={() => onPaymentMethodChange(method.id)}
            className={`rounded-2xl border px-3 py-2 text-start text-sm transition ${
              paymentMethod === method.id
                ? "border-emerald-300 bg-emerald-50 text-emerald-900"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
            }`}
          >
            {lang === "en" ? method.labelEn : method.labelAr}
          </button>
        ))}
      </div>
      <input
        value={paymentReference}
        onChange={(event) => onPaymentReferenceChange(event.target.value)}
        placeholder={t("subscription.paymentReferencePlaceholder")}
        className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-300"
      />
      <textarea
        value={paymentNote}
        onChange={(event) => onPaymentNoteChange(event.target.value)}
        placeholder={t("subscription.paymentNotePlaceholder")}
        rows={2}
        className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-300"
      />
    </div>
  );
}
