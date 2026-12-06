"use client";

import { FormEvent, useState } from "react";
import ModalShell from "@/components/ui/ModalShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";

export default function RevealBalancesPasswordModal({
  onClose,
  onSuccess,
}: {
  onClose: () => void;
  onSuccess: () => void;
}) {
  const t = useTranslations();
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);

    if (!password) {
      setError(t("dashboard.revealPasswordRequired"));
      return;
    }

    setSubmitting(true);

    try {
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError || !user?.email) {
        setError(t("dashboard.revealPasswordFailed"));
        return;
      }

      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password,
      });

      if (signInError) {
        setError(t("dashboard.revealPasswordWrong"));
        return;
      }

      onSuccess();
    } catch {
      setError(t("dashboard.revealPasswordFailed"));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <ModalShell onClose={onClose} dialog maxWidthClassName="sm:max-w-md">
      <form onSubmit={handleSubmit} className="space-y-4 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            {t("dashboard.revealPasswordTitle")}
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            {t("dashboard.revealPasswordSubtitle")}
          </p>
        </div>

        <label className="block space-y-2">
          <span className="text-sm font-medium text-slate-700">
            {t("auth.password")}
          </span>
          <input
            type="password"
            autoFocus
            autoComplete="current-password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        {error ? (
          <p className="rounded-2xl bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
        ) : null}

        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
          >
            {t("common.cancel")}
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="rounded-2xl bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {submitting
              ? t("dashboard.revealPasswordChecking")
              : t("dashboard.revealPasswordConfirm")}
          </button>
        </div>
      </form>
    </ModalShell>
  );
}
