"use client";

import { useMemo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import AddonLockedPanel from "@/components/subscriptions/AddonLockedPanel";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import PageLoading from "@/components/ui/PageLoading";
import { findAddonByPath } from "@/lib/subscriptions/addons";

export default function AddonGate({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const location = useLocation();
  const { loading, addons, canAccessRoute } = useAddonAccess();

  const matched = useMemo(
    () => findAddonByPath(addons, location.pathname),
    [addons, location.pathname],
  );

  if (loading) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (!matched || canAccessRoute(location.pathname)) {
    return children;
  }

  return <AddonLockedPanel addon={matched} />;
}
