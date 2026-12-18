"use client";

import Link from "@/components/router/Link";
import { useRouter } from "@/lib/router/navigation";
import { FormEvent, useEffect, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import SiteFooter from "@/components/layout/SiteFooter";
import RegisterAddonPacksPreview from "@/components/subscriptions/RegisterAddonPacksPreview";
import SubscriptionPricingCards from "@/components/subscriptions/SubscriptionPricingCards";
import PasswordInput from "@/components/ui/PasswordInput";
import { enableNotificationsForNewAccount } from "@/lib/notifications/defaults";
import { createClient } from "@/lib/supabase/client";
import { getAuthCallbackUrl } from "@/lib/supabase/site-url";
import { loadSubscriptionPricing } from "@/lib/subscriptions/pricing-api";
import { DEFAULT_SUBSCRIPTION_PRICING } from "@/lib/subscriptions/pricing";

export default function RegisterPage() {
  const t = useTranslations();
  const router = useRouter();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pricing, setPricing] = useState(DEFAULT_SUBSCRIPTION_PRICING);

  useEffect(() => {
    let cancelled = false;
    const supabase = createClient();

    void loadSubscriptionPricing(supabase).then((result) => {
      if (!cancelled) {
        setPricing(result.pricing);
      }
    });

    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: getAuthCallbackUrl("/guide?welcome=1"),
        data: {
          full_name: fullName,
          phone: phone.trim(),
        },
      },
    });

    if (signUpError) {
      setError(signUpError.message);
      setLoading(false);
      return;
    }

    await enableNotificationsForNewAccount();

    if (data.session) {
      router.push("/guide?welcome=1");
      router.refresh();
      return;
    }

    setMessage(t("auth.registerSuccessConfirm"));
    setLoading(false);
  }

  return (
    <div className="flex min-h-full flex-col bg-gradient-to-b from-emerald-50 to-slate-50">
      <div className="flex flex-1 items-center justify-center px-4 py-12">
        <div className="w-full max-w-md rounded-3xl border border-emerald-100 bg-white p-8 shadow-sm">
          <p className="text-sm text-emerald-700">{t("common.appShortName")}</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-900">{t("auth.registerTitle")}</h1>
          <p className="mt-2 text-sm text-slate-500">{t("auth.registerSubtitle")}</p>

          <div className="mt-5">
            <SubscriptionPricingCards pricing={pricing} />
            <RegisterAddonPacksPreview currency={pricing.currency} />
          </div>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("auth.name")}</span>
              <input
                type="text"
                required
                value={fullName}
                onChange={(event) => setFullName(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("common.phone")}</span>
              <input
                type="tel"
                required
                value={phone}
                onChange={(event) => setPhone(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("auth.email")}</span>
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                className="w-full rounded-2xl border border-slate-200 px-4 py-3 outline-none transition focus:border-emerald-500"
              />
            </label>

            <label className="block space-y-2">
              <span className="text-sm font-medium text-slate-700">{t("auth.password")}</span>
              <PasswordInput
                required
                minLength={6}
                value={password}
                onChange={setPassword}
                autoComplete="new-password"
              />
            </label>

            {error ? (
              <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
            ) : null}

            {message ? (
              <p className="rounded-2xl bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                {message}
              </p>
            ) : null}

            <p className="text-xs leading-6 text-slate-500">
              {t("auth.registerAgreePrefix")}{" "}
              <Link href="/terms" className="font-medium text-emerald-700">
                {t("auth.terms")}
              </Link>{" "}
              {t("auth.registerAgreeAnd")}{" "}
              <Link href="/privacy" className="font-medium text-emerald-700">
                {t("auth.privacy")}
              </Link>
              .
            </p>

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-2xl bg-emerald-600 px-4 py-3 font-medium text-white transition hover:bg-emerald-700 disabled:opacity-60"
            >
              {loading ? t("auth.registerCreating") : t("auth.registerSubmit")}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-slate-500">
            {t("auth.hasAccount")}{" "}
            <Link href="/login" className="font-medium text-emerald-700">
              {t("auth.loginLinkAlt")}
            </Link>
          </p>
        </div>
      </div>
      <SiteFooter />
    </div>
  );
}
