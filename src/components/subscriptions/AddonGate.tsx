"use client";

import { useEffect, useMemo, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import AddonLockedPanel from "@/components/subscriptions/AddonLockedPanel";
import { useAddonAccess } from "@/hooks/useAddonAccess";
import PageLoading from "@/components/ui/PageLoading";
import { findAddonByPath } from "@/lib/subscriptions/addons";
import { touchAddonUsage } from "@/lib/subscriptions/addons-api";
import { createClient } from "@/lib/supabase/client";

export default function AddonGate({ children }: { children: ReactNode }) {
  const t = useTranslations();
  const location = useLocation();
  const { loading, addons, canAccessRoute } = useAddonAccess();

  const matched = useMemo(
    () => findAddonByPath(addons, location.pathname),
    [addons, location.pathname],
  );

  const allowed = !matched || canAccessRoute(location.pathname);

  useEffect(() => {
    if (loading || !matched || !allowed) {
      return;
    }

    const supabase = createClient();
    void touchAddonUsage(supabase, matched.feature_key);
  }, [allowed, loading, matched]);

  if (loading) {
    return <PageLoading label={t("common.loading")} />;
  }

  if (!matched || allowed) {
    return children;
  }

  return <AddonLockedPanel addon={matched} />;
}
