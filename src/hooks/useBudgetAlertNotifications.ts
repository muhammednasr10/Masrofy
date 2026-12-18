"use client";

import { useEffect } from "react";
import type { DashboardAlert } from "@/lib/alerts/dashboard";
import { notifyBudgetAlerts } from "@/lib/notifications/budget-push";

export function useBudgetAlertNotifications(
  alerts: DashboardAlert[],
  locale: "ar" | "en",
  referenceDate: Date,
) {
  useEffect(() => {
    void notifyBudgetAlerts(alerts, locale, referenceDate);
  }, [alerts, locale, referenceDate]);
}
