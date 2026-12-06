"use client";

import { useEffect, useState } from "react";
import { useTour } from "@/components/guide/TourProvider";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export default function GuideQuickTourBanner() {
  const t = useTranslations();
  const { startQuickTour } = useTour();
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        return;
      }

      const { data: profile } = await supabase
        .from("profiles")
        .select(
          "created_at, guide_tour_completed, guide_quick_tour_reminder_dismissed",
        )
        .eq("id", user.id)
        .maybeSingle();

      if (cancelled || !profile) {
        return;
      }

      const createdAt = profile.created_at ? new Date(profile.created_at).getTime() : 0;
      const oldEnough = createdAt > 0 && Date.now() - createdAt >= WEEK_MS;
      const completed = Boolean(profile.guide_tour_completed);
      const dismissed = Boolean(profile.guide_quick_tour_reminder_dismissed);

      setVisible(oldEnough && completed && !dismissed);
    }

    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!visible) {
    return null;
  }

  async function dismiss() {
    setBusy(true);
    const supabase = createClient();
    await supabase.rpc("dismiss_guide_quick_tour_reminder");
    // Fallback if RPC missing
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      await supabase
        .from("profiles")
        .update({ guide_quick_tour_reminder_dismissed: true })
        .eq("id", user.id);
    }
    setBusy(false);
    setVisible(false);
  }

  return (
    <div className="border-b border-sky-100 bg-sky-50 px-4 py-3">
      <div className="mx-auto flex max-w-7xl flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-sky-950">{t("guide.quickTourBannerHint")}</p>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={busy}
            onClick={() => {
              startQuickTour();
              void dismiss();
            }}
            className="rounded-xl bg-sky-600 px-3 py-1.5 text-xs font-medium text-white transition hover:bg-sky-700 disabled:opacity-60"
          >
            {t("guide.tourSection.quick")}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void dismiss()}
            className="rounded-xl border border-sky-200 bg-white px-3 py-1.5 text-xs font-medium text-sky-900 transition hover:bg-sky-100 disabled:opacity-60"
          >
            {t("common.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
