"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "@/components/router/Link";
import { useRouter } from "@/lib/router/navigation";
import AuthShell, {
  authInputClassName,
  authLabelClassName,
  authPrimaryButtonClassName,
} from "@/components/auth/AuthShell";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import PasswordInput from "@/components/ui/PasswordInput";
import { createClient } from "@/lib/supabase/client";
import { getSupabaseConfigHint, resolveAuthFeedback } from "@/lib/supabase/auth-errors";
import { checkSupabaseHealth } from "@/lib/supabase/health";

function resolveAuthMessage(
  message: string,
  t: (key: string, params?: Record<string, string | number>) => string,
) {
  if (message.startsWith("auth.errSupabaseUnreachable|")) {
    const host = message.split("|")[1] ?? "unknown";
    return t("auth.errSupabaseUnreachable", { host });
  }

  if (message.startsWith("auth.")) {
    return t(message);
  }

  return resolveAuthFeedback(message, t);
}

export default function LoginPage() {
  const router = useRouter();
  const t = useTranslations();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [connectionWarning, setConnectionWarning] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const configHintKey = getSupabaseConfigHint();
  const configHint = configHintKey ? resolveAuthMessage(configHintKey, t) : null;

  useEffect(() => {
    if (configHintKey) {
      return;
    }

    let cancelled = false;

    void checkSupabaseHealth(createClient())
      .then((data) => {
        if (!cancelled && !data.connected) {
          setConnectionWarning(resolveAuthMessage(data.message || "auth.connectionFailed", t));
        }
      })
      .catch(() => {
        if (!cancelled) {
          setConnectionWarning(t("auth.connectionFailed"));
        }
      });

    return () => {
      cancelled = true;
    };
  }, [configHintKey, t]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(resolveAuthMessage(signInError.message, t));
        setLoading(false);
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (submitError) {
      const message =
        submitError instanceof Error ? submitError.message : String(submitError);
      setError(resolveAuthMessage(message, t));
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={t("auth.loginTitle")}
      subtitle={t("auth.loginSubtitle")}
      heroTitle={t("auth.loginHeroTitle")}
      heroSubtitle={t("auth.loginHeroSubtitle")}
      heroFeatures={[
        t("auth.loginHeroFeature1"),
        t("auth.loginHeroFeature2"),
        t("auth.loginHeroFeature3"),
      ]}
      footer={
        <p className="text-center text-sm text-slate-500">
          {t("auth.noAccount")}{" "}
          <Link href="/register" className="font-medium text-emerald-700 hover:text-emerald-800">
            {t("auth.createAccount")}
          </Link>
        </p>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <label className="block space-y-2">
          <span className={authLabelClassName}>{t("auth.email")}</span>
          <input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className={authInputClassName}
            placeholder="name@example.com"
          />
        </label>

        <label className="block space-y-2">
          <div className="flex items-center justify-between gap-3">
            <span className={authLabelClassName}>{t("auth.password")}</span>
            <Link
              href="/forgot-password"
              className="text-sm font-medium text-emerald-700 hover:text-emerald-800"
            >
              {t("auth.forgotPassword")}
            </Link>
          </div>
          <PasswordInput
            required
            minLength={6}
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
          />
        </label>

        {configHint ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">{configHint}</p>
        ) : null}

        {connectionWarning ? (
          <p className="rounded-2xl bg-amber-50 px-4 py-3 text-sm text-amber-800">
            {connectionWarning}
          </p>
        ) : null}

        {error ? (
          <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
        ) : null}

        <button type="submit" disabled={loading} className={authPrimaryButtonClassName}>
          {loading ? t("auth.loggingIn") : t("auth.loginButton")}
        </button>
      </form>
    </AuthShell>
  );
}
