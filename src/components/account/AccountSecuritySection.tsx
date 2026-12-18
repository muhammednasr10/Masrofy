"use client";

import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  loadRequirePasswordForBalances,
  saveRequirePasswordForBalances,
} from "@/lib/dashboard/balance-visibility-prefs";
import { createClient } from "@/lib/supabase/client";

type AccountSecuritySectionProps = {
  email: string;
  emailVerified: boolean;
  onFeedback: (error: string | null, message: string | null) => void;
};

export default function AccountSecuritySection({
  email,
  emailVerified,
  onFeedback,
}: AccountSecuritySectionProps) {
  const t = useTranslations();
  const [resending, setResending] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [requirePasswordForBalances, setRequirePasswordForBalances] = useState(false);

  useEffect(() => {
    setRequirePasswordForBalances(loadRequirePasswordForBalances());
  }, []);

  async function handleResendVerification() {
    setResending(true);
    onFeedback(null, null);

    const supabase = createClient();
    const { error } = await supabase.auth.resend({
      type: "signup",
      email,
    });

    if (error) {
      onFeedback(error.message, null);
    } else {
      onFeedback(null, t("account.msgVerificationSent"));
    }

    setResending(false);
  }

  async function handlePasswordSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onFeedback(null, null);

    if (newPassword.length < 6) {
      onFeedback(t("account.errPasswordTooShort"), null);
      return;
    }

    if (newPassword !== confirmPassword) {
      onFeedback(t("account.errPasswordMismatch"), null);
      return;
    }

    setSavingPassword(true);
    const supabase = createClient();
    const { error } = await supabase.auth.updateUser({ password: newPassword });

    if (error) {
      onFeedback(error.message, null);
    } else {
      setNewPassword("");
      setConfirmPassword("");
      onFeedback(null, t("account.msgPasswordUpdated"));
    }

    setSavingPassword(false);
  }

  function handleBalancePrivacyToggle() {
    const next = !requirePasswordForBalances;
    setRequirePasswordForBalances(next);
    saveRequirePasswordForBalances(next);
  }

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{t("account.securityTitle")}</h3>

      <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
        <p className="text-sm font-medium text-slate-900">
          {t("account.balancePrivacyTitle")}
        </p>
        <p className="mt-1 text-sm text-slate-500">
          {t("account.balancePrivacySubtitle")}
        </p>
        <label className="mt-4 flex cursor-pointer items-start gap-3">
          <input
            type="checkbox"
            checked={requirePasswordForBalances}
            onChange={handleBalancePrivacyToggle}
            className="mt-1 h-4 w-4 rounded border-slate-300 text-emerald-600 focus:ring-emerald-500"
          />
          <span>
            <span className="block text-sm font-medium text-slate-900">
              {t("account.balanceRequirePassword")}
            </span>
            <span className="mt-0.5 block text-xs text-slate-500">
              {requirePasswordForBalances
                ? t("account.balanceRequirePasswordOn")
                : t("account.balanceRequirePasswordOff")}
            </span>
          </span>
        </label>
      </div>

      <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 px-4 py-4">
        <p className="text-sm font-medium text-slate-900">{t("account.emailConfirmTitle")}</p>
        <p className="mt-1 text-sm text-slate-500">
          {emailVerified ? t("account.emailVerified") : t("account.emailUnverified")}
        </p>
        {!emailVerified ? (
          <button
            type="button"
            onClick={handleResendVerification}
            disabled={resending}
            className="mt-3 rounded-2xl bg-emerald-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
          >
            {resending ? t("account.resending") : t("account.resendVerification")}
          </button>
        ) : null}
      </div>

      <form onSubmit={handlePasswordSubmit} className="mt-6 space-y-4">
        <p className="text-sm font-medium text-slate-900">{t("account.changePasswordTitle")}</p>

        <label className="block space-y-2">
          <span className="text-sm text-slate-700">{t("account.newPassword")}</span>
          <input
            type="password"
            minLength={6}
            value={newPassword}
            onChange={(event) => setNewPassword(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <label className="block space-y-2">
          <span className="text-sm text-slate-700">{t("account.confirmPassword")}</span>
          <input
            type="password"
            minLength={6}
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none focus:border-emerald-500"
          />
        </label>

        <button
          type="submit"
          disabled={savingPassword || !newPassword}
          className="rounded-2xl border border-slate-200 px-5 py-3 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-60"
        >
          {savingPassword ? t("account.updatingPassword") : t("account.updatePassword")}
        </button>
      </form>
    </section>
  );
}
