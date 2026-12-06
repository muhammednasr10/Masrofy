"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { SupportContact } from "@/lib/support/contact";

type AdminSupportPanelProps = {
  contact: SupportContact;
  saving: boolean;
  error: string | null;
  message: string | null;
  onSave: (contact: SupportContact) => Promise<boolean>;
};

export default function AdminSupportPanel({
  contact,
  saving,
  error,
  message,
  onSave,
}: AdminSupportPanelProps) {
  const t = useTranslations();
  const [draft, setDraft] = useState(contact);

  useEffect(() => {
    setDraft(contact);
  }, [contact]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    await onSave(draft);
  }

  function updateField<K extends keyof SupportContact>(key: K, value: SupportContact[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h2 className="text-lg font-semibold text-slate-900">{t("admin.supportTitle")}</h2>
      <p className="mt-1 text-sm text-slate-500">{t("admin.supportDesc")}</p>

      {error ? (
        <p className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
      ) : null}
      {message === "support-saved" ? (
        <p className="mt-4 rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
          {t("admin.supportSaved")}
        </p>
      ) : null}

      <form onSubmit={(event) => void handleSubmit(event)} className="mt-6 space-y-4">
        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("admin.supportEmail")}</span>
          <input
            type="email"
            value={draft.email}
            onChange={(event) => updateField("email", event.target.value)}
            placeholder="support@masrofy.app"
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">{t("admin.supportPhone")}</span>
          <input
            type="tel"
            value={draft.phone}
            onChange={(event) => updateField("phone", event.target.value)}
            placeholder="201012345678"
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
            dir="ltr"
          />
          <span className="block text-xs text-slate-500">{t("admin.supportPhoneHint")}</span>
        </label>

        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("admin.supportFacebook")}</span>
            <input
              type="url"
              value={draft.facebookUrl}
              onChange={(event) => updateField("facebookUrl", event.target.value)}
              placeholder="https://facebook.com/..."
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              dir="ltr"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("admin.supportInstagram")}</span>
            <input
              type="url"
              value={draft.instagramUrl}
              onChange={(event) => updateField("instagramUrl", event.target.value)}
              placeholder="https://instagram.com/..."
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              dir="ltr"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("admin.supportTiktok")}</span>
            <input
              type="url"
              value={draft.tiktokUrl}
              onChange={(event) => updateField("tiktokUrl", event.target.value)}
              placeholder="https://tiktok.com/@..."
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              dir="ltr"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("admin.supportX")}</span>
            <input
              type="url"
              value={draft.xUrl}
              onChange={(event) => updateField("xUrl", event.target.value)}
              placeholder="https://x.com/..."
              className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
              dir="ltr"
            />
          </label>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="rounded-2xl bg-emerald-600 px-5 py-3 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60"
        >
          {saving ? t("admin.supportSaving") : t("admin.supportSave")}
        </button>
      </form>
    </section>
  );
}
