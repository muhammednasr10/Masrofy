"use client";

import { useCallback, useEffect, useState } from "react";
import { useTour } from "@/components/guide/TourProvider";
import { useSearchParams, useRouter } from "@/lib/router/navigation";
import {
  loadGuidePageData,
  markGuideReportsAcknowledged,
  markGuideWelcomeSeen,
  type GuidePageData,
} from "@/lib/guide";
import { createClient } from "@/lib/supabase/client";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import { usePageFeedback } from "@/hooks/usePageFeedback";

export function useGuidePage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { startTour } = useTour();
  const { error, message, setError, setMessage, clearFeedback } = usePageFeedback();
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState<GuidePageData | null>(null);
  const [busy, setBusy] = useState(false);
  const showWelcome = searchParams.get("welcome") === "1";

  const reload = useCallback(async () => {
    const supabase = createClient();
    const user = await requireAuthenticatedUser(supabase);
    const next = await loadGuidePageData(supabase, user.id);
    setData(next);
    return next;
  }, []);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const next = await reload();
        if (!cancelled) {
          setData(next);
        }
      } catch (loadError) {
        if (!cancelled) {
          setError(loadError instanceof Error ? loadError.message : "تعذر تحميل الدليل.");
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [reload, setError]);

  async function dismissWelcome(next: "tour" | "later" | "home") {
    setBusy(true);
    clearFeedback();

    try {
      const supabase = createClient();
      const user = await requireAuthenticatedUser(supabase);
      await markGuideWelcomeSeen(supabase, user.id);
      setData((current) =>
        current
          ? {
              ...current,
              flags: { ...current.flags, guide_welcome_seen: true },
            }
          : current,
      );
      router.replace("/guide");

      if (next === "tour") {
        startTour();
      } else if (next === "home") {
        router.push("/dashboard");
      }
    } catch (dismissError) {
      setError(dismissError instanceof Error ? dismissError.message : "تعذر حفظ حالة الترحيب.");
    } finally {
      setBusy(false);
    }
  }

  async function acknowledgeReports() {
    setBusy(true);
    clearFeedback();

    try {
      const supabase = createClient();
      const user = await requireAuthenticatedUser(supabase);
      await markGuideReportsAcknowledged(supabase, user.id);
      const next = await reload();
      setData(next);
      setMessage("تم. تقدر ترجع للتقارير في أي وقت من القائمة.");
    } catch (ackError) {
      setError(ackError instanceof Error ? ackError.message : "تعذر حفظ الخطوة.");
    } finally {
      setBusy(false);
    }
  }

  function restartTour() {
    void (async () => {
      try {
        const supabase = createClient();
        const user = await requireAuthenticatedUser(supabase);
        if (!data?.flags.guide_welcome_seen) {
          await markGuideWelcomeSeen(supabase, user.id);
        }
      } catch {
        // Still start the tour locally.
      }
      startTour();
    })();
  }

  return {
    loading,
    busy,
    error,
    message,
    data,
    showWelcome: showWelcome && !(data?.flags.guide_welcome_seen ?? false),
    dismissWelcome,
    acknowledgeReports,
    restartTour,
    reload,
  };
}
