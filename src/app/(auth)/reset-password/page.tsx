"use client";

import Link from "@/components/router/Link";
import { useRouter } from "@/lib/router/navigation";
import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import PasswordInput from "@/components/ui/PasswordInput";

export default function ResetPasswordPage() {
  const t = useTranslations();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [checkingSession, setCheckingSession] = useState(true);

  useEffect(() => {
    async function verifySession() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError(t("auth.resetInvalidLink"));
      }

      setCheckingSession(false);
    }

    verifySession();
  }, [t]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (password.length < 6) {
      setError(t("auth.resetPasswordTooShort"));
      return;
    }

    if (password !== confirmPassword) {
      setError(t("auth.resetPasswordMismatch"));
      return;
    }

    setLoading(true);
    const supabase = createClient();
    const { error: updateError } = await supabase.auth.updateUser({ password });

    if (updateError) {
      setError(updateError.message);
      setLoading(false);
      return;
    }

    setMessage(t("auth.resetPasswordUpdated"));
    setLoading(false);
    router.push("/dashboard");
    router.refresh();
  }

  if (checkingSession) {
    return (
      <p className="px-4 py-12 text-sm text-slate-500">{t("auth.resetCheckingLink")}</p>
    );
  }

  const hasRecoverySession = !error;

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 shadow-sm">
        <p className="text-sm text-emerald-700">{t("common.appShortName")}</p>
        <h1 className="mt-2 text-2xl font-semibold text-slate-900">{t("auth.resetNewTitle")}</h1>
        <p className="mt-2 text-sm text-slate-500">{t("auth.resetNewSubtitle")}</p>

        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        {hasRecoverySession ? (
          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("auth.resetNewPassword")}</span>
            <PasswordInput
              required
              minLength={6}
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
            />
          </label>

          <label className="block space-y-2">
            <span className="text-sm font-medium text-slate-700">{t("auth.resetConfirmPassword")}</span>
            <PasswordInput
              required
              minLength={6}
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
            />
          </label>

          {message ? (
            <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">{message}</p>
          ) : null}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-2xl bg-emerald-600 px-4 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {loading ? t("common.saving") : t("auth.resetSavePassword")}
          </button>
        </form>
        ) : null}

        <p className="mt-6 text-center text-sm text-slate-500">
          <Link href="/forgot-password" className="font-medium text-emerald-700">
            {t("auth.resetRequestNewLink")}
          </Link>
        </p>
      </div>
    </div>
  );
}
