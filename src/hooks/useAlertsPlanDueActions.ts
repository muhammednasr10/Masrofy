"use client";

import { useCallback, type Dispatch, type SetStateAction } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import type { DuePlanLine } from "@/lib/plan/expected-day";
import { writePlanDueAnswer } from "@/lib/plan/expected-day";
import { translateMaybePlanMessage } from "@/lib/plan/message-keys";
import { recordPlanDueTransaction } from "@/lib/plan/record-plan-due";
import { useRouter } from "@/lib/router/navigation";
import { createClient } from "@/lib/supabase/client";

type PlanDueActionsInput = {
  setDuePlanLines: Dispatch<SetStateAction<DuePlanLine[]>>;
  setActingId: (id: string | null) => void;
  setActionError: (error: string | null) => void;
};

export function useAlertsPlanDueActions({
  setDuePlanLines,
  setActingId,
  setActionError,
}: PlanDueActionsInput) {
  const t = useTranslations();
  const router = useRouter();

  const confirmPlanDue = useCallback(
    async (line: DuePlanLine) => {
      setActingId(line.answerId);
      setActionError(null);

      try {
        await recordPlanDueTransaction(createClient(), line);
        writePlanDueAnswer(line.answerId, "yes");
        setDuePlanLines((current) => current.filter((item) => item.answerId !== line.answerId));
        router.refresh();
      } catch (caught) {
        const raw = caught instanceof Error ? caught.message : "alerts.errRecordAmount";
        if (raw.startsWith("plan.")) {
          setActionError(translateMaybePlanMessage(raw, t));
        } else if (raw.startsWith("auth.") || raw.startsWith("alerts.")) {
          setActionError(t(raw));
        } else {
          setActionError(raw);
        }
      } finally {
        setActingId(null);
      }
    },
    [router, setActingId, setActionError, setDuePlanLines, t],
  );

  const dismissPlanDue = useCallback(
    async (line: DuePlanLine) => {
      setActingId(line.answerId);
      setActionError(null);
      writePlanDueAnswer(line.answerId, "no");
      setDuePlanLines((current) => current.filter((item) => item.answerId !== line.answerId));
      setActingId(null);
    },
    [setActingId, setActionError, setDuePlanLines],
  );

  return { confirmPlanDue, dismissPlanDue };
}
