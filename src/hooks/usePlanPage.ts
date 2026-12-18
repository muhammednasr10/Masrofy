"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { usePageFeedback } from "@/hooks/usePageFeedback";
import { loadPlanPageData } from "@/lib/plan";
import { resolveLoadedMonthDraftState } from "@/lib/plan/month-drafts-load";
import { useAnnualPlanForm } from "@/hooks/useAnnualPlanForm";
import { useCategoryForm } from "@/hooks/useCategoryForm";
import { usePlanPersistence } from "@/hooks/usePlanPersistence";
import { useSyncCompleteListener } from "@/hooks/useSyncCompleteListener";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { normalizeMonthStartDay } from "@/lib/calendar";
import { emptyHorizonLine, type HorizonLineDraft } from "@/lib/plan/horizon";
import { horizonLinesFromItems } from "@/lib/plan/horizon-lines";
import { buildHorizonMonthPlan } from "@/lib/plan/month-from-horizon";
import { buildPlanPageDerived } from "@/lib/plan/plan-page-derived";
import type {
  AnnualPlanTemplate,
  AnnualPlanTemplateItem,
  Category,
  HorizonPlan,
  HorizonPlanItem,
  Investment,
  MonthlyPlan,
  PlanItem,
  Transaction,
  Wallet,
} from "@/lib/types/database";

export function usePlanPage() {
  const t = useTranslations();
  const { error, message, setError, setMessage, clearFeedback } = usePageFeedback();
  const {
    locale,
    planMonthKey,
    setPlanMonthKey,
    referenceDate,
    month,
    planYear,
    setMonthStartDay,
    monthStartDay,
  } = useMonthPeriod();
  const [categories, setCategories] = useState<Category[]>([]);
  const [plan, setPlan] = useState<MonthlyPlan | null>(null);
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [annualTemplate, setAnnualTemplate] = useState<AnnualPlanTemplate | null>(null);
  const [annualTemplateItems, setAnnualTemplateItems] = useState<AnnualPlanTemplateItem[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [transactionsBeforeMonth, setTransactionsBeforeMonth] = useState<Transaction[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [currency, setCurrency] = useState("EGP");
  const [plannedIncome, setPlannedIncome] = useState("");
  const [categoryPlans, setCategoryPlans] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState("");
  const [horizonPlan, setHorizonPlan] = useState<HorizonPlan | null>(null);
  const [horizonLines, setHorizonLines] = useState<Record<string, HorizonLineDraft>>({});
  const [horizonItems, setHorizonItems] = useState<HorizonPlanItem[]>([]);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    setLoading(true);
    clearFeedback();

    const supabase = createClient();
    const bundle = await loadPlanPageData(supabase, {
      monthStart: month.start,
      monthEnd: month.end,
      planYear,
    });

    const typedCategories = bundle.categories;
    const horizonLinesForMonth = horizonLinesFromItems(
      typedCategories,
      bundle.horizonItems,
      month.start,
    );
    const horizonMonth = buildHorizonMonthPlan(
      typedCategories,
      horizonLinesForMonth,
      month.start,
      month.end,
    );

    setHorizonPlan(bundle.horizonPlan);
    setHorizonItems(bundle.horizonItems);
    setHorizonLines(horizonLinesForMonth);

    setCurrency(bundle.currency);
    setMonthStartDay(normalizeMonthStartDay(bundle.monthStartDay));
    setCategories(typedCategories);
    setTransactions(bundle.transactions);
    setTransactionsBeforeMonth(bundle.transactionsBeforeMonth);
    setWallets(bundle.wallets);
    setInvestments(bundle.investments);
    setAnnualTemplate(bundle.annualTemplate);
    setAnnualTemplateItems(bundle.annualTemplateItems);

    const loaded = resolveLoadedMonthDraftState({
      categories: typedCategories,
      plan: bundle.plan,
      planItems: bundle.planItems,
      planError: bundle.planError,
      annualTemplate: bundle.annualTemplate,
      annualTemplateItems: bundle.annualTemplateItems,
      horizonUsesHorizon: horizonMonth.usesHorizon,
      horizonPlannedIncome: horizonMonth.plannedIncome,
      horizonPlannedByCategory: horizonMonth.plannedByCategory,
    });

    if (loaded.planError) {
      setError(loaded.planError);
    }

    setPlan(loaded.plan);
    setPlanItems(loaded.planItems);
    setPlannedIncome(loaded.draft.income);
    setCategoryPlans(loaded.draft.plans);
    setNotes(loaded.draft.notes);
    setLoading(false);
  }, [clearFeedback, month.end, month.start, planYear, setError, setMonthStartDay]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSyncCompleteListener(loadData);

  const {
    comparison,
    monthOverrides,
    horizonMonthLive,
    effectiveCategoryPlans,
    wealthForecast,
  } = useMemo(
    () =>
      buildPlanPageDerived({
        categories,
        horizonLines,
        horizonItems,
        plan,
        planItems,
        transactions,
        transactionsBeforeMonth,
        wallets,
        investments,
        annualTemplate,
        annualTemplateItems,
        categoryPlans,
        monthStart: month.start,
        monthEnd: month.end,
        monthStartDay,
        planMonthKey,
        planYear,
        referenceDate,
        locale,
      }),
    [
      annualTemplate,
      annualTemplateItems,
      categories,
      categoryPlans,
      horizonItems,
      horizonLines,
      investments,
      locale,
      month.end,
      month.start,
      monthStartDay,
      plan,
      planItems,
      planMonthKey,
      planYear,
      referenceDate,
      transactions,
      transactionsBeforeMonth,
      wallets,
    ],
  );

  const { addAnnualCategory, ...annual } = useAnnualPlanForm({
    categories,
    planYear,
    monthStartDay,
    plannedIncome,
    notes,
    categoryPlans,
    annualTemplate,
    annualTemplateItems,
    setAnnualTemplate,
    setAnnualTemplateItems,
    setPlannedIncome,
    setNotes,
    setCategoryPlans,
    loadData,
    clearFeedback,
    setMessage,
  });

  function handleCategoryCreated(category: Category) {
    setCategories((current) => [...current, category]);
    setCategoryPlans((current) => ({
      ...current,
      [category.id]: current[category.id] ?? "",
    }));
    addAnnualCategory(category.id);
    setHorizonLines((current) => ({
      ...current,
      [category.id]: current[category.id] ?? emptyHorizonLine(month.start),
    }));
    setMessage(t("plan.msgCategoryAdded", { name: category.name }));
  }

  const categoryForm = useCategoryForm(categories, handleCategoryCreated);

  function handleCategoryPlanChange(categoryId: string, value: string) {
    setCategoryPlans((current) => ({
      ...current,
      [categoryId]: value,
    }));
  }

  const { saving, horizonSaving, monthSaveStatus, horizonSaveStatus } = usePlanPersistence({
    loading,
    categories,
    horizonLines,
    monthStart: month.start,
    plannedIncome,
    notes,
    effectiveCategoryPlans,
    usesHorizon: horizonMonthLive.usesHorizon,
    horizonPlannedByCategory: horizonMonthLive.plannedByCategory,
    categoryPlans,
    setHorizonPlan,
    setHorizonItems,
    setPlan,
    setPlanItems,
    setError,
    saveErrorFallback: t("plan.errSave"),
    saveHorizonErrorFallback: t("plan.errSaveHorizon"),
  });

  return {
    loading,
    saving,
    monthSaveStatus,
    error,
    message,
    currency,
    locale,
    planMonthKey,
    planYear,
    monthStart: month.start,
    monthEnd: month.end,
    comparison,
    monthOverrides,
    wealthForecast,
    horizonLines,
    horizonSaving,
    horizonSaveStatus,
    hasHorizonPlan: Boolean(horizonPlan),
    setHorizonLine: (categoryId: string, patch: Partial<HorizonLineDraft>) => {
      setHorizonLines((current) => {
        const line = current[categoryId] ?? emptyHorizonLine(month.start);

        return {
          ...current,
          [categoryId]: { ...line, ...patch },
        };
      });
    },
    wallets,
    categories,
    plannedIncome,
    categoryPlans: effectiveCategoryPlans,
    notes,
    hasAnnualTemplate: Boolean(annualTemplate),
    monthStartDay,
    setPlanMonthKey,
    setPlannedIncome,
    handleCategoryPlanChange,
    setNotes,
    categoryForm,
    ...annual,
  };
}
