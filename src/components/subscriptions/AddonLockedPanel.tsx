"use client";

import Link from "@/components/router/Link";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import AddonLockedRelatedPacks from "@/components/subscriptions/AddonLockedRelatedPacks";
import AddonUnlockPaymentFields from "@/components/subscriptions/AddonUnlockPaymentFields";
import { useAddonLockedPanel } from "@/hooks/useAddonLockedPanel";
import { useAddonUnlockPayment } from "@/hooks/useAddonUnlockPayment";
import { useFormat } from "@/hooks/useFormat";
import { addonTitle, type SubscriptionAddon } from "@/lib/subscriptions/addons";

export default function AddonLockedPanel({ addon }: { addon: SubscriptionAddon }) {
  const t = useTranslations();
  const { locale } = useLocale();
  const { formatCurrency } = useFormat();
  const lang = locale === "en" ? "en" : "ar";
  const panel = useAddonLockedPanel(addon);
  const payment = useAddonUnlockPayment(lang);

  function requestWithPayment(input: { featureKey?: string; packKey?: string }) {
    void panel.submitRequest({ ...input, note: payment.buildNote() });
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

      <AddonUnlockPaymentFields
        lang={lang}
        paymentMethod={payment.paymentMethod}
        paymentReference={payment.paymentReference}
        paymentNote={payment.paymentNote}
        onPaymentMethodChange={payment.setPaymentMethod}
        onPaymentReferenceChange={payment.setPaymentReference}
        onPaymentNoteChange={payment.setPaymentNote}
      />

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
