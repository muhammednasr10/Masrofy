"use client";

import { useCallback, useEffect, useState } from "react";
import { useLocale, useTranslations } from "@/components/i18n/LocaleProvider";
import { useSelectedMonth } from "@/components/month/SelectedMonthProvider";
import { useBudgetAlertNotifications } from "@/hooks/useBudgetAlertNotifications";
import { useDueRecurringNotifications } from "@/hooks/useDueRecurringNotifications";
import { useSyncCompleteListener } from "@/hooks/useSyncCompleteListener";
import { applyAdminRequestDigestAlerts } from "@/lib/alerts/apply-admin-request-digest";
import type { DashboardAlert } from "@/lib/alerts/dashboard";
import { loadHeaderAlerts } from "@/lib/alerts/load-alerts";
import type { DuePlanLine } from "@/lib/plan/expected-day";
import { loadDuePlanLines, notifyDuePlanLines } from "@/lib/plan/load-due-plan-lines";
import { usePathname } from "@/lib/router/navigation";
import { createClient } from "@/lib/supabase/client";
import type { RecurringTransaction } from "@/lib/types/database";

export function useAlertsLoader() {
  const { locale } = useLocale();
  const t = useTranslations();
  const { referenceDate } = useSelectedMonth();
  const pathname = usePathname();
  const isArabic = locale !== "en";

  const [alerts, setAlerts] = useState<DashboardAlert[]>([]);
  const [dueRecurrings, setDueRecurrings] = useState<RecurringTransaction[]>([]);
  const [duePlanLines, setDuePlanLines] = useState<DuePlanLine[]>([]);
  const [currency, setCurrency] = useState("EGP");
  const [walletNames, setWalletNames] = useState<Record<string, string>>({});

  const loadAlerts = useCallback(async () => {
    try {
      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const [payload, duePlans, { data: walletRows }] = await Promise.all([
        loadHeaderAlerts(supabase, user?.id, locale, referenceDate),
        loadDuePlanLines(),
        supabase.from("wallets").select("id, name"),
      ]);

      setAlerts(applyAdminRequestDigestAlerts(payload.alerts ?? [], t));
      setDueRecurrings(payload.dueRecurrings ?? []);
      setDuePlanLines(duePlans);
      setCurrency(payload.currency ?? "EGP");
      setWalletNames(
        Object.fromEntries((walletRows ?? []).map((wallet) => [wallet.id, wallet.name])),
      );
      await notifyDuePlanLines(duePlans, isArabic, user?.id);
    } catch {
      // Ignore alert fetch failures in the shell.
    }
  }, [isArabic, locale, referenceDate, t]);

  useEffect(() => {
    void loadAlerts();
  }, [pathname, loadAlerts]);

  useSyncCompleteListener(loadAlerts);
  useDueRecurringNotifications(dueRecurrings, locale);
  useBudgetAlertNotifications(alerts, locale === "en" ? "en" : "ar", referenceDate);

  return {
    alerts,
    dueRecurrings,
    duePlanLines,
    setDuePlanLines,
    currency,
    walletNames,
    loadAlerts,
  };
}
