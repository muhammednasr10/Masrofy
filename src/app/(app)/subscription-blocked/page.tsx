"use client";

import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { useRouter } from "@/lib/router/navigation";

export default function SubscriptionBlockedPage() {
  const t = useTranslations();
  const router = useRouter();

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.replace("/login");
  }

  return (
    <section className="mx-auto max-w-lg rounded-3xl border border-rose-100 bg-white p-6 shadow-sm sm:p-8">
      <p className="text-sm font-medium text-rose-700">{t("subscription.blockedEyebrow")}</p>
      <h1 className="mt-2 text-2xl font-semibold text-slate-900">{t("subscription.blockedTitle")}</h1>
      <p className="mt-3 text-sm leading-6 text-slate-600">{t("subscription.blockedDesc")}</p>
      <ul className="mt-4 space-y-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-700">
        <li>{t("subscription.blockedValueCore")}</li>
        <li>{t("subscription.blockedValueCapture")}</li>
        <li>{t("subscription.blockedValueSupport")}</li>
      </ul>
      <p className="mt-4 text-sm text-slate-600">{t("subscription.blockedPaymentHint")}</p>
      <button
        type="button"
        onClick={() => void handleSignOut()}
        className="mt-6 rounded-2xl bg-slate-900 px-5 py-3 text-sm font-medium text-white hover:bg-slate-800"
      >
        {t("subscription.blockedSignOut")}
      </button>
    </section>
  );
}
