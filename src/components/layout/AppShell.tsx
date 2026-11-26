"use client";

import { type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { AlertsProvider } from "@/components/alerts/AlertsProvider";
import { DashboardBalanceVisibilityProvider } from "@/components/dashboard/DashboardBalanceVisibility";
import { useLocale } from "@/components/i18n/LocaleProvider";
import AppQuickActions from "@/components/layout/AppQuickActions";
import MobileBottomNav from "@/components/layout/MobileBottomNav";
import { useDailySpendReminder } from "@/hooks/useDailySpendReminder";
import { SUBSCRIPTION_BLOCKED_PATH } from "@/lib/subscriptions/access";

export default function AppShell({ children }: { children: ReactNode }) {
  const { locale } = useLocale();
  const location = useLocation();
  const blocked = location.pathname === SUBSCRIPTION_BLOCKED_PATH;
  useDailySpendReminder(locale);

  return (
    <DashboardBalanceVisibilityProvider>
      <AlertsProvider>
        {children}
        {blocked ? null : (
          <>
            <AppQuickActions />
            <MobileBottomNav />
          </>
        )}
      </AlertsProvider>
    </DashboardBalanceVisibilityProvider>
  );
}
