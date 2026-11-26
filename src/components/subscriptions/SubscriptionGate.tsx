"use client";

import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import PageLoading from "@/components/ui/PageLoading";
import { useSubscriptionAccess } from "@/hooks/useSubscriptionAccess";
import { useRouter } from "@/lib/router/navigation";
import { SUBSCRIPTION_BLOCKED_PATH } from "@/lib/subscriptions/access";

export default function SubscriptionGate({ children }: { children: ReactNode }) {
  const access = useSubscriptionAccess();
  const router = useRouter();
  const location = useLocation();
  const onBlockedPage = location.pathname === SUBSCRIPTION_BLOCKED_PATH;

  useEffect(() => {
    if (access.loading) {
      return;
    }

    if (!access.allowed && !onBlockedPage) {
      router.replace(SUBSCRIPTION_BLOCKED_PATH);
      return;
    }

    if (access.allowed && onBlockedPage) {
      router.replace("/dashboard");
    }
  }, [access, onBlockedPage, router]);

  if (access.loading) {
    return <PageLoading label="جاري التحقق من الاشتراك..." />;
  }

  if (!access.allowed && !onBlockedPage) {
    return <PageLoading label="جاري التحويل..." />;
  }

  return children;
}
