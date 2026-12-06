"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "@/components/router/Link";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import { isTrialActive } from "@/lib/subscriptions/addon-trials";
import { addonTitle, findAddonByPath } from "@/lib/subscriptions/addons";

const DAY_MS = 24 * 60 * 60 * 1000;

function dismissKey(endsAt: string) {
  return `masrofy:trial-ending-dismissed:${endsAt}`;
}

export default function AddonTrialEndingBanner() {
  const t = useTranslations();
  const { locale } = useLocale();
  const { trials, addons } = useAddonAccess();
  const [dismissed, setDismissed] = useState(false);

  const endingTrial = useMemo(() => {
    const now = Date.now();
    return (
      trials.find((trial) => {
        if (!isTrialActive(trial, new Date(now))) {
          return false;
        }
        const remaining = new Date(trial.ends_at).getTime() - now;
        return remaining > 0 && remaining <= DAY_MS;
      }) ?? null
    );
  }, [trials]);

  useEffect(() => {
    if (!endingTrial) {
      setDismissed(false);
      return;
    }
    setDismissed(window.localStorage.getItem(dismissKey(endingTrial.ends_at)) === "1");
  }, [endingTrial]);

  if (!endingTrial || dismissed) {
    return null;
  }

  const addon =
    addons.find((item) => item.feature_key === endingTrial.feature_key) ??
    findAddonByPath(addons, `/${endingTrial.feature_key}`);
  const name = addon
    ? addonTitle(addon, locale === "en" ? "en" : "ar")
    : endingTrial.feature_key;

  function dismiss() {
    window.localStorage.setItem(dismissKey(endingTrial!.ends_at), "1");
    setDismissed(true);
  }

  return (
    <div className="border-b border-amber-100 bg-amber-50 px-4 py-3">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-amber-950">
          {t("subscription.trialEndingHint", { name })}
        </p>
        <div className="flex flex-wrap gap-2">
          <Link
            href={addon?.route_path ?? "/account?tab=addons"}
            className="rounded-xl bg-amber-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-amber-700"
          >
            {t("subscription.trialEndingCta")}
          </Link>
          <button
            type="button"
            onClick={dismiss}
            className="rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs font-medium text-amber-900 transition hover:bg-amber-100"
          >
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
