"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { PlanAutoSaveStatus } from "@/components/plan/PlanAutoSaveHint";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import {
  parsePlannedIncome,
  persistHorizonPlan,
  persistMonthlyPlan,
} from "@/lib/plan";
import type { HorizonLineDraft } from "@/lib/plan/horizon";
import { translateMaybePlanMessage } from "@/lib/plan/message-keys";
import type { Category, HorizonPlan, HorizonPlanItem, MonthlyPlan, PlanItem } from "@/lib/types/database";

type UsePlanPersistenceOptions = {
  loading: boolean;
  categories: Category[];
  horizonLines: Record<string, HorizonLineDraft>;
  monthStart: string;
  plannedIncome: string;
  notes: string;
  effectiveCategoryPlans: Record<string, string>;
  usesHorizon: boolean;
  horizonPlannedByCategory: Map<string, number> | undefined;
  categoryPlans: Record<string, string>;
  setHorizonPlan: (plan: HorizonPlan | null) => void;
  setHorizonItems: (items: HorizonPlanItem[]) => void;
  setPlan: (plan: MonthlyPlan | null) => void;
  setPlanItems: (items: PlanItem[] | ((current: PlanItem[]) => PlanItem[])) => void;
  setError: (message: string | null) => void;
  saveErrorFallback: string;
  saveHorizonErrorFallback: string;
};

export function usePlanPersistence({
  loading,
  categories,
  horizonLines,
  monthStart,
  plannedIncome,
  notes,
  effectiveCategoryPlans,
  usesHorizon,
  horizonPlannedByCategory,
  categoryPlans,
  setHorizonPlan,
  setHorizonItems,
  setPlan,
  setPlanItems,
  setError,
  saveErrorFallback,
  saveHorizonErrorFallback,
}: UsePlanPersistenceOptions) {
  const t = useTranslations();
  const [saving, setSaving] = useState(false);
  const [horizonSaving, setHorizonSaving] = useState(false);
  const [monthSaveStatus, setMonthSaveStatus] = useState<PlanAutoSaveStatus>("idle");
  const [horizonSaveStatus, setHorizonSaveStatus] = useState<PlanAutoSaveStatus>("idle");
  const monthAutosaveReadyRef = useRef(false);
  const horizonAutosaveReadyRef = useRef(false);
  const monthSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const horizonSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const monthSavedHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const horizonSavedHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const saveHorizonPlan = useCallback(async () => {
    setHorizonSaving(true);
    setHorizonSaveStatus("saving");

    try {
      const supabase = createClient();
      const saved = await persistHorizonPlan(supabase, categories, horizonLines);
      setHorizonPlan(saved.plan);
      setHorizonItems(saved.items);
      setHorizonSaveStatus("saved");
      if (horizonSavedHintTimerRef.current) {
        clearTimeout(horizonSavedHintTimerRef.current);
      }
      horizonSavedHintTimerRef.current = setTimeout(() => {
        setHorizonSaveStatus((current) => (current === "saved" ? "idle" : current));
      }, 1800);
    } catch (saveError) {
      setHorizonSaveStatus("error");
      const raw = saveError instanceof Error ? saveError.message : saveHorizonErrorFallback;
      setError(translateMaybePlanMessage(raw, t));
    } finally {
      setHorizonSaving(false);
    }
  }, [categories, horizonLines, saveHorizonErrorFallback, setError, setHorizonItems, setHorizonPlan, t]);

  const saveMonthPlan = useCallback(async () => {
    if (parsePlannedIncome(plannedIncome) === null) {
      return;
    }

    setSaving(true);
    setMonthSaveStatus("saving");

    try {
      const supabase = createClient();
      const savedPlan = await persistMonthlyPlan(
        supabase,
        categories,
        monthStart,
        plannedIncome,
        notes,
        effectiveCategoryPlans,
        usesHorizon ? horizonPlannedByCategory : undefined,
      );

      const { data: itemRows, error: itemsError } = await supabase
        .from("plan_items")
        .select("*, categories(name, icon, color)")
        .eq("plan_id", savedPlan.id)
        .order("sort_order", { ascending: true });

      if (itemsError) {
        throw new Error(itemsError.message);
      }

      setPlan(savedPlan);
      setPlanItems((itemRows ?? []) as PlanItem[]);
      setMonthSaveStatus("saved");
      if (monthSavedHintTimerRef.current) {
        clearTimeout(monthSavedHintTimerRef.current);
      }
      monthSavedHintTimerRef.current = setTimeout(() => {
        setMonthSaveStatus((current) => (current === "saved" ? "idle" : current));
      }, 1800);
    } catch (saveError) {
      setMonthSaveStatus("error");
      const raw = saveError instanceof Error ? saveError.message : saveErrorFallback;
      setError(translateMaybePlanMessage(raw, t));
    } finally {
      setSaving(false);
    }
  }, [
    t,
    categories,
    effectiveCategoryPlans,
    horizonPlannedByCategory,
    monthStart,
    notes,
    plannedIncome,
    saveErrorFallback,
    setError,
    setPlan,
    setPlanItems,
    usesHorizon,
  ]);

  const saveMonthPlanRef = useRef(saveMonthPlan);
  const saveHorizonPlanRef = useRef(saveHorizonPlan);
  saveMonthPlanRef.current = saveMonthPlan;
  saveHorizonPlanRef.current = saveHorizonPlan;

  useEffect(() => {
    if (loading) {
      monthAutosaveReadyRef.current = false;
      horizonAutosaveReadyRef.current = false;
      return;
    }

    const readyTimer = setTimeout(() => {
      monthAutosaveReadyRef.current = true;
      horizonAutosaveReadyRef.current = true;
    }, 400);

    return () => clearTimeout(readyTimer);
  }, [loading, monthStart]);

  useEffect(() => {
    if (!monthAutosaveReadyRef.current || loading) {
      return;
    }

    if (monthSaveTimerRef.current) {
      clearTimeout(monthSaveTimerRef.current);
    }

    monthSaveTimerRef.current = setTimeout(() => {
      void saveMonthPlanRef.current();
    }, 900);

    return () => {
      if (monthSaveTimerRef.current) {
        clearTimeout(monthSaveTimerRef.current);
      }
    };
  }, [categoryPlans, loading, notes, plannedIncome]);

  useEffect(() => {
    if (!horizonAutosaveReadyRef.current || loading) {
      return;
    }

    if (horizonSaveTimerRef.current) {
      clearTimeout(horizonSaveTimerRef.current);
    }

    horizonSaveTimerRef.current = setTimeout(() => {
      void saveHorizonPlanRef.current();
    }, 900);

    return () => {
      if (horizonSaveTimerRef.current) {
        clearTimeout(horizonSaveTimerRef.current);
      }
    };
  }, [horizonLines, loading]);

  useEffect(() => {
    return () => {
      if (monthSavedHintTimerRef.current) {
        clearTimeout(monthSavedHintTimerRef.current);
      }
      if (horizonSavedHintTimerRef.current) {
        clearTimeout(horizonSavedHintTimerRef.current);
      }
    };
  }, []);

  return {
    saving,
    horizonSaving,
    monthSaveStatus,
    horizonSaveStatus,
  };
}
