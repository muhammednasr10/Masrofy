"use client";

import { useState } from "react";
import Link from "@/components/router/Link";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import AddonLockedRelatedPacks from "@/components/subscriptions/AddonLockedRelatedPacks";
import { useAddonLockedPanel } from "@/hooks/useAddonLockedPanel";
import { useFormat } from "@/hooks/useFormat";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";
import {
  buildUnlockPaymentNote,
  UNLOCK_PAYMENT_METHODS,
  type UnlockPaymentMethod,
} from "@/lib/subscriptions/payment-methods";

export default function AddonLockedPanel({ addon }: { addon: SubscriptionAddon }) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const lang = locale === "en" ? "en" : "ar";
  const panel = useAddonLockedPanel(addon);
  const [paymentMethod, setPaymentMethod] = useState<UnlockPaymentMethod>("vodafone_cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  function requestWithPayment(input: { featureKey?: string; packKey?: string }) {
    const note = buildUnlockPaymentNote({
      method: paymentMethod,
      reference: paymentReference,
      extra: paymentNote,
      lang,
    });
    void panel.submitRequest({ ...input, note });
  }

  return (
    <section className="mx-auto max-w-lg space-y-4 rounded-3xl border border-amber-100 bg-white p-6 shadow-sm">
      <div>
        <p className="text-sm font-medium text-amber-800">{t("subscription.addonLockedEyebrow")}</p>
        <h1 className="mt-2 text-xl font-semibold text-slate-900">{addonTitle(addon, lang)}</h1>
        <p className="mt-2 text-sm text-slate-600">{t("subscription.addonLockedDesc")}</p>
        <p className="mt-3 text-sm text-slate-600">{t("subscription.addonValueHint")}</p>
        <p className="mt-4 text-lg font-semibold text-emerald-800">
          {formatCurrency(addon.price, panel.currency)}
        </p>
      </div>

      {panel.error ? (
        <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{panel.error}</p>
      ) : null}
      {panel.message ? (
        <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {panel.message}
        </p>
      ) : null}

      <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50 p-4">
        <p className="text-sm font-medium text-slate-800">{t("subscription.paymentTitle")}</p>
        <p className="text-xs text-slate-500">{t("subscription.paymentHint")}</p>
        <div className="grid gap-2 sm:grid-cols-2">
          {UNLOCK_PAYMENT_METHODS.map((method) => (
            <button
              key={method.id}
              type="button"
              onClick={() => setPaymentMethod(method.id)}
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
          onChange={(event) => setPaymentReference(event.target.value)}
          placeholder={t("subscription.paymentReferencePlaceholder")}
          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-300"
        />
        <textarea
          value={paymentNote}
          onChange={(event) => setPaymentNote(event.target.value)}
          placeholder={t("subscription.paymentNotePlaceholder")}
          rows={2}
          className="w-full rounded-2xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none focus:border-emerald-300"
        />
      </div>

      <div className="flex flex-wrap gap-3">
        {!panel.hasUsedTrial ? (
          <button
            type="button"
            disabled={panel.busyKey === "trial"}
            onClick={() => void panel.startTrial()}
            className="rounded-2xl bg-sky-600 px-5 py-3 text-sm font-medium text-white hover:bg-sky-700 disabled:opacity-60"
          >
            {t("subscription.addonStartTrial")}
          </button>
        ) : null}
        <button
          type="button"
          disabled={
            panel.pendingFeature || panel.busyKey === `feature:${addon.feature_key}`
          }
          onClick={() => requestWithPayment({ featureKey: addon.feature_key })}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {panel.pendingFeature
            ? t("subscription.addonRequestPending")
            : t("subscription.addonRequestUnlock")}
        </button>
        <Link
          href="/account?tab=addons"
          className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {t("subscription.addonMyRequests")}
        </Link>
        <Link
          href="/dashboard"
          className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          {t("subscription.addonBackHome")}
        </Link>
      </div>

      <AddonLockedRelatedPacks
        packs={panel.relatedPacks}
        currency={panel.currency}
        pendingPackKeys={panel.pendingPackKeys}
        busyKey={panel.busyKey}
        onRequestPack={(packKey) => requestWithPayment({ packKey })}
      />
    </section>
  );
}
