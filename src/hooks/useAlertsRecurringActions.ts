"use client";

import { useCallback, useState } from "react";
import {
  registerRecurringDueTransaction,
  skipRecurringDueTransaction,
} from "@/lib/recurring/due-actions";
import { useRouter } from "@/lib/router/navigation";
import { createClient } from "@/lib/supabase/client";
import type { RecurringTransaction } from "@/lib/types/database";

export function useAlertsRecurringActions(reload: () => Promise<void>) {
  const router = useRouter();
  const [actingId, setActingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const registerDue = useCallback(
    async (recurring: RecurringTransaction) => {
      setActingId(recurring.id);
      setActionError(null);

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setActionError("auth_required");
        setActingId(null);
        return;
      }

      const result = await registerRecurringDueTransaction(supabase, user.id, recurring);

      if (!result.ok) {
        setActionError(result.error);
        setActingId(null);
        return;
      }

      await reload();
      router.refresh();
      setActingId(null);
    },
    [reload, router],
  );

  const skipDue = useCallback(
    async (recurring: RecurringTransaction) => {
      setActingId(recurring.id);
      setActionError(null);

      const supabase = createClient();
      const result = await skipRecurringDueTransaction(supabase, recurring);

      if (!result.ok) {
        setActionError(result.error);
        setActingId(null);
        return;
      }

      await reload();
      router.refresh();
      setActingId(null);
    },
    [reload, router],
  );

  return {
    actingId,
    setActingId,
    actionError,
    setActionError,
    registerDue,
    skipDue,
  };
}
