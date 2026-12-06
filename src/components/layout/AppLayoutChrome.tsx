"use client";

import { type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import GuideQuickTourBanner from "@/components/guide/GuideQuickTourBanner";
import { AppNav } from "@/components/layout/AppNav";
import NotificationsBootstrapBanner from "@/components/layout/NotificationsBootstrapBanner";
import AddonTrialEndingBanner from "@/components/subscriptions/AddonTrialEndingBanner";
import { useLastSeenHeartbeat } from "@/hooks/useLastSeenHeartbeat";
import { SUBSCRIPTION_BLOCKED_PATH } from "@/lib/subscriptions/access";

export default function AppLayoutChrome({ children }: { children: ReactNode }) {
  const location = useLocation();
  const blocked = location.pathname === SUBSCRIPTION_BLOCKED_PATH;
  useLastSeenHeartbeat(true);

  if (blocked) {
    return (
      <div className="flex min-h-full w-full items-center justify-center overflow-x-hidden bg-gradient-to-b from-rose-50 to-slate-50 px-3 py-10">
        {children}
      </div>
    );
  }

  return (
    <div className="min-h-full w-full overflow-x-hidden bg-gradient-to-b from-emerald-50 to-slate-50">
      <NotificationsBootstrapBanner />
      <GuideQuickTourBanner />
      <AddonTrialEndingBanner />
      <AppNav />
      <main className="mx-auto w-full min-w-0 max-w-7xl overflow-x-hidden px-3 py-4 pb-36 sm:px-4 sm:py-8 md:px-6 md:pb-28">
        {children}
      </main>
    </div>
  );
}
