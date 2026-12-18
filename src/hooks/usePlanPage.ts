"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { usePageFeedback } from "@/hooks/usePageFeedback";
import type { PlanAutoSaveStatus } from "@/components/plan/PlanAutoSaveHint";
import {
  buildPlanComparison,
  categoryPlansFromItems,
  categoryPlansFromTemplateItems,
  emptyCategoryPlans,
  parsePlannedIncome,
  persistHorizonPlan,
  persistMonthlyPlan,
  rollCategoryPlansToParents,
} from "@/lib/plan";
import { useAnnualPlanForm } from "@/hooks/useAnnualPlanForm";
import { useCategoryForm } from "@/hooks/useCategoryForm";
import { useSyncCompleteListener } from "@/hooks/useSyncCompleteListener";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { getCategoryDescendantIds, getParentCategories } from "@/lib/categories/hierarchy";
import { isExpenseCategory } from "@/lib/categories/flow";
import { normalizeMonthStartDay } from "@/lib/calendar";
import {
  BALANCE_TRANSACTION_COLUMNS,
  TRANSACTION_LIST_HARD_LIMIT,
} from "@/lib/transactions/query-bounds";
import { emptyHorizonLine, type HorizonLineDraft } from "@/lib/plan/horizon";
import { horizonLinesFromItems } from "@/lib/plan/horizon-lines";
import { buildHorizonMonthPlan } from "@/lib/plan/month-from-horizon";
import {
  buildMonthPlanOverrides,
  mergeHorizonCategoryAmounts,
  resolveEffectiveMonthPlan,
} from "@/lib/plan/month-overrides";
import { buildPlanPageWealthForecast } from "@/lib/plan/plan-page-forecast";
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
  const [horizonSaving, setHorizonSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [monthSaveStatus, setMonthSaveStatus] = useState<PlanAutoSaveStatus>("idle");
  const [horizonSaveStatus, setHorizonSaveStatus] = useState<PlanAutoSaveStatus>("idle");
  const monthAutosaveReadyRef = useRef(false);
  const horizonAutosaveReadyRef = useRef(false);
  const monthSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const horizonSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const monthSavedHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const horizonSavedHintTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    clearFeedback();

    const supabase = createClient();
    const [
      { data: profile },
      { data: categoryRows },
      { data: transactionRows },
      { data: priorTransactionRows },
      { data: walletRows },
      { data: investmentRows },
      { data: annualRow },
      { data: horizonRow },
    ] = await Promise.all([
        supabase.from("profiles").select("currency, month_start_day").maybeSingle(),
        supabase.from("categories").select("*").order("sort_order", { ascending: true }),
        supabase
          .from("transactions")
          .select("*, categories(name, icon, color)")
          .gte("transaction_date", month.start)
          .lte("transaction_date", month.end)
          .order("transaction_date", { ascending: false })
          .limit(TRANSACTION_LIST_HARD_LIMIT),
        supabase
          .from("transactions")
          .select(BALANCE_TRANSACTION_COLUMNS)
          .lt("transaction_date", month.start),
        supabase.from("wallets").select("*"),
        supabase.from("investments").select("*"),
        supabase
          .from("annual_plan_templates")
          .select("*")
          .eq("plan_year", planYear)
          .maybeSingle(),
        supabase.from("horizon_plans").select("*").maybeSingle(),
      ]);

    const typedCategories = (categoryRows ?? []) as Category[];
    const typedAnnualTemplate = (annualRow as AnnualPlanTemplate | null) ?? null;
    let typedAnnualItems: AnnualPlanTemplateItem[] = [];

    if (typedAnnualTemplate) {
      const { data: annualItemRows, error: annualItemsError } = await supabase
        .from("annual_plan_template_items")
        .select("*")
        .eq("template_id", typedAnnualTemplate.id)
        .order("sort_order", { ascending: true });

      if (annualItemsError) {
        setError(annualItemsError.message);
        setLoading(false);
        return;
      }

      typedAnnualItems = (annualItemRows ?? []) as AnnualPlanTemplateItem[];
    }

    const typedHorizonPlan = (horizonRow as HorizonPlan | null) ?? null;
    let typedHorizonItems: HorizonPlanItem[] = [];

    if (typedHorizonPlan) {
      const { data: horizonItemRows, error: horizonItemsError } = await supabase
        .from("horizon_plan_items")
        .select("*")
        .eq("plan_id", typedHorizonPlan.id)
        .order("sort_order", { ascending: true });

      if (horizonItemsError) {
        setError(horizonItemsError.message);
        setLoading(false);
        return;
      }

      typedHorizonItems = (horizonItemRows ?? []) as HorizonPlanItem[];
    }

    const horizonLinesForMonth = horizonLinesFromItems(
      typedCategories,
      typedHorizonItems,
      month.start,
    );
    const horizonMonth = buildHorizonMonthPlan(
      typedCategories,
      horizonLinesForMonth,
      month.start,
      month.end,
    );

    setHorizonPlan(typedHorizonPlan);
    setHorizonItems(typedHorizonItems);
    setHorizonLines(horizonLinesForMonth);

    function plansFromHorizonAmounts(plannedByCategory: Map<string, number>) {
      const next = emptyCategoryPlans(typedCategories);

      for (const [categoryId, amount] of plannedByCategory) {
        next[categoryId] = String(amount);
      }

      const rolled = rollCategoryPlansToParents(typedCategories, plannedByCategory);

      for (const [categoryId, amount] of Object.entries(rolled)) {
        if (!plannedByCategory.has(categoryId)) {
          next[categoryId] = amount;
        }
      }

      return next;
    }

    function applyMonthDrafts(
      income: string,
      plans: Record<string, string>,
      noteText: string,
      monthItems: PlanItem[] | null,
    ) {
      if (monthItems && horizonMonth.usesHorizon) {
        const merged = mergeHorizonCategoryAmounts(
          horizonMonth.plannedByCategory,
          monthItems,
        );
        setPlannedIncome(income);
        setCategoryPlans(plansFromHorizonAmounts(merged));
        setNotes(noteText);
        return;
      }

      if (monthItems) {
        setPlannedIncome(income);
        setCategoryPlans(plans);
        setNotes(noteText);
        return;
      }

      if (horizonMonth.usesHorizon) {
        setPlannedIncome(horizonMonth.plannedIncome > 0 ? String(horizonMonth.plannedIncome) : "");
        setCategoryPlans(plansFromHorizonAmounts(horizonMonth.plannedByCategory));
        setNotes(noteText);
        return;
      }

      setPlannedIncome(income);
      setCategoryPlans(plans);
      setNotes(noteText);
    }

    setCurrency(profile?.currency ?? "EGP");
    setMonthStartDay(normalizeMonthStartDay(profile?.month_start_day));
    setCategories(typedCategories);
    setTransactions((transactionRows ?? []) as Transaction[]);
    setTransactionsBeforeMonth((priorTransactionRows ?? []) as Transaction[]);
    setWallets((walletRows ?? []) as Wallet[]);
    setInvestments((investmentRows ?? []) as Investment[]);
    setAnnualTemplate(typedAnnualTemplate);
    setAnnualTemplateItems(typedAnnualItems);

    const { data: planRow, error: planError } = await supabase
      .from("monthly_plans")
      .select("*")
      .eq("plan_month", month.start)
      .maybeSingle();

    if (planError) {
      setError(planError.message);
      setPlan(null);
      setPlanItems([]);
      applyMonthDrafts("", emptyCategoryPlans(typedCategories), "", null);
      setLoading(false);
      return;
    }

    const typedPlan = (planRow as MonthlyPlan | null) ?? null;
    setPlan(typedPlan);

    if (!typedPlan) {
      setPlanItems([]);
      if (typedAnnualTemplate) {
        applyMonthDrafts(
          String(typedAnnualTemplate.planned_income),
          categoryPlansFromTemplateItems(typedCategories, typedAnnualItems),
          typedAnnualTemplate.notes ?? "",
          null,
        );
      } else {
        applyMonthDrafts("", emptyCategoryPlans(typedCategories), "", null);
      }
      setLoading(false);
      return;
    }

    const savedIncome = String(typedPlan.planned_income);
    const savedNotes = typedPlan.notes ?? "";

    const { data: itemRows, error: itemsError } = await supabase
      .from("plan_items")
      .select("*, categories(name, icon, color)")
      .eq("plan_id", typedPlan.id)
      .order("sort_order", { ascending: true });

    if (itemsError) {
      setError(itemsError.message);
      setPlanItems([]);
      applyMonthDrafts(savedIncome, emptyCategoryPlans(typedCategories), savedNotes, []);
      setLoading(false);
      return;
    }

    const typedItems = (itemRows ?? []) as PlanItem[];
    setPlanItems(typedItems);
    applyMonthDrafts(
      savedIncome,
      categoryPlansFromItems(typedCategories, typedItems),
      savedNotes,
      typedItems,
    );
    setLoading(false);
  }, [clearFeedback, month.end, month.start, planYear, setError]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSyncCompleteListener(loadData);

  const comparison = useMemo(() => {
    const resolved = resolveEffectiveMonthPlan(
      categories,
      horizonLines,
      month.start,
      month.end,
      plan,
      planItems,
    );

    return buildPlanComparison({
      categories,
      plan: resolved.plan,
      planItems: resolved.planItems,
      transactions,
      referenceDate,
      monthStartDay,
      locale,
    });
  }, [
    categories,
    horizonLines,
    locale,
    month.end,
    month.start,
    monthStartDay,
    plan,
    planItems,
    referenceDate,
    transactions,
  ]);

  const monthOverrides = useMemo(
    () =>
      buildMonthPlanOverrides(
        categories,
        horizonLines,
        month.start,
        month.end,
        plan,
        planItems,
      ),
    [categories, horizonLines, month.end, month.start, plan, planItems],
  );

  const horizonMonthLive = useMemo(
    () => buildHorizonMonthPlan(categories, horizonLines, month.start, month.end),
    [categories, horizonLines, month.end, month.start],
  );

  const effectiveCategoryPlans = useMemo(() => {
    if (!horizonMonthLive.usesHorizon) {
      return categoryPlans;
    }

    const next = emptyCategoryPlans(categories);

    for (const [categoryId, amount] of horizonMonthLive.plannedByCategory) {
      next[categoryId] = amount > 0 ? String(amount) : "0";
    }

    const parentBaseline = rollCategoryPlansToParents(
      categories,
      horizonMonthLive.plannedByCategory,
    );

    for (const [categoryId, amount] of Object.entries(parentBaseline)) {
      if (!next[categoryId]) {
        next[categoryId] = amount;
      }
    }

    const explicitById = new Map(
      planItems.map((item) => [item.category_id, Number(item.planned_amount) || 0]),
    );

    for (const [categoryId, value] of Object.entries(categoryPlans)) {
      if (explicitById.has(categoryId)) {
        if (value !== "") {
          next[categoryId] = value;
        } else {
          next[categoryId] = String(explicitById.get(categoryId) ?? 0);
        }
        continue;
      }

      if (value !== "" && value !== (next[categoryId] ?? "")) {
        next[categoryId] = value;
      }
    }

    for (const parent of getParentCategories(categories)) {
      if (!isExpenseCategory(parent)) {
        continue;
      }

      const descendantIds = [...getCategoryDescendantIds(parent.id, categories)];

      if (descendantIds.length === 0) {
        continue;
      }

      if (horizonMonthLive.plannedByCategory.has(parent.id)) {
        continue;
      }

      const childTotal = descendantIds.reduce(
        (total, categoryId) => total + (Number(next[categoryId]) || 0),
        0,
      );
      next[parent.id] = childTotal > 0 ? String(childTotal) : "0";
    }

    return next;
  }, [categories, categoryPlans, horizonMonthLive, planItems]);

  const wealthForecast = useMemo(
    () =>
      buildPlanPageWealthForecast({
        categories,
        comparison,
        horizonItems,
        annualTemplate,
        annualTemplateItems,
        wallets,
        transactionsBeforeMonth,
        investments,
        monthStart: month.start,
        monthStartDay,
        planMonthKey,
        planYear,
      }),
    [
      annualTemplate,
      annualTemplateItems,
      categories,
      comparison,
      horizonItems,
      investments,
      month.start,
      monthStartDay,
      planMonthKey,
      planYear,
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
    setMessage(`تمت إضافة فئة "${category.name}".`);
  }

  const categoryForm = useCategoryForm(categories, handleCategoryCreated);

  function handleCategoryPlanChange(categoryId: string, value: string) {
    setCategoryPlans((current) => ({
      ...current,
      [categoryId]: value,
    }));
  }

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
      setError(saveError instanceof Error ? saveError.message : "تعذر حفظ الخطة الكاملة.");
    } finally {
      setHorizonSaving(false);
    }
  }, [categories, horizonLines, setError]);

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
        month.start,
        plannedIncome,
        notes,
        effectiveCategoryPlans,
        horizonMonthLive.usesHorizon ? horizonMonthLive.plannedByCategory : undefined,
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
      setError(saveError instanceof Error ? saveError.message : "تعذر حفظ الخطة.");
    } finally {
      setSaving(false);
    }
  }, [
    categories,
    effectiveCategoryPlans,
    horizonMonthLive.plannedByCategory,
    horizonMonthLive.usesHorizon,
    month.start,
    notes,
    plannedIncome,
    setError,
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
  }, [loading, month.start]);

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
