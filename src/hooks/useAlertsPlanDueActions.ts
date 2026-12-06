"use client";

import { useCallback, type Dispatch, type SetStateAction } from "react";
import type { DuePlanLine } from "@/lib/plan/expected-day";
import { writePlanDueAnswer } from "@/lib/plan/expected-day";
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
        setActionError(caught instanceof Error ? caught.message : "تعذر تسجيل المبلغ.");
      } finally {
        setActingId(null);
      }
    },
    [router, setActingId, setActionError, setDuePlanLines],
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
