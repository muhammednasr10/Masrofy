"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  buildMonthlyTrend,
  buildYearlyOverview,
  filterTransactionsForMonth,
  getRecentMonthKeys,
  summarizeTransactionsByWallet,
} from "@/lib/reports";
import { loadReportsPageData } from "@/lib/reports/load-page-data";
import { buildPlanComparison } from "@/lib/plan";
import { normalizeMonthStartDay } from "@/lib/calendar";
import { summarizeInvestments } from "@/lib/investments/utils";
import { useMonthPeriod } from "@/hooks/useMonthPeriod";
import { useSyncCompleteListener } from "@/hooks/useSyncCompleteListener";
import type {
  Category,
  Investment,
  InvestmentProfitEntry,
  MonthlyPlan,
  PlanItem,
  Transaction,
  Wallet,
  WalletReconciliation,
} from "@/lib/types/database";
import { summarizeTransactions } from "@/lib/utils/summary";
import {
  summarizePortfolioWealth,
  summarizeWalletBalances,
} from "@/lib/wallets";

export function useReportsPage() {
  const {
    locale,
    planMonthKey,
    setPlanMonthKey,
    referenceDate,
    month,
    planYear,
    monthStartDay,
    setMonthStartDay,
  } = useMonthPeriod();
  const [currency, setCurrency] = useState("EGP");
  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [investments, setInvestments] = useState<Investment[]>([]);
  const [profitEntries, setProfitEntries] = useState<InvestmentProfitEntry[]>([]);
  const [yearTransactions, setYearTransactions] = useState<Transaction[]>([]);
  const [allTransactions, setAllTransactions] = useState<Transaction[]>([]);
  const [plan, setPlan] = useState<MonthlyPlan | null>(null);
  const [planItems, setPlanItems] = useState<PlanItem[]>([]);
  const [reconciliations, setReconciliations] = useState<WalletReconciliation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);

    const bundle = await loadReportsPageData(createClient(), {
      planYear,
      planMonthKey,
      monthStartDay,
    });

    if (bundle.planError) {
      setError(bundle.planError);
    }

    setCurrency(bundle.currency);
    setMonthStartDay(normalizeMonthStartDay(bundle.monthStartDay));
    setCategories(bundle.categories);
    setWallets(bundle.wallets);
    setInvestments(bundle.investments);
    setProfitEntries(bundle.profitEntries);
    setYearTransactions(bundle.yearTransactions);
    setAllTransactions(bundle.allTransactions);
    setReconciliations(bundle.reconciliations);
    setPlan(bundle.plan);
    setPlanItems(bundle.planItems);
    setLoading(false);
  }, [planMonthKey, planYear, monthStartDay, setMonthStartDay]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  useSyncCompleteListener(loadData);

  const monthTransactions = useMemo(
    () => filterTransactionsForMonth(yearTransactions, planMonthKey, monthStartDay, locale),
    [yearTransactions, planMonthKey, monthStartDay, locale],
  );

  const monthSummary = useMemo(
    () => summarizeTransactions(monthTransactions),
    [monthTransactions],
  );

  const walletActivity = useMemo(
    () => summarizeTransactionsByWallet(monthTransactions, wallets),
    [monthTransactions, wallets],
  );

  const planComparison = useMemo(
    () =>
      buildPlanComparison({
        categories,
        plan,
        planItems,
        transactions: monthTransactions,
        referenceDate,
        monthStartDay,
        locale,
      }),
    [categories, locale, plan, planItems, monthTransactions, referenceDate, monthStartDay],
  );

  const recentTrend = useMemo(
    () =>
      buildMonthlyTrend(
        yearTransactions,
        getRecentMonthKeys(planMonthKey, 6, monthStartDay),
        monthStartDay,
        locale,
      ),
    [yearTransactions, planMonthKey, monthStartDay, locale],
  );

  const yearlyOverview = useMemo(
    () => buildYearlyOverview(yearTransactions, planYear, monthStartDay, locale),
    [yearTransactions, planYear, monthStartDay, locale],
  );

  const portfolioSummary = useMemo(
    () => summarizePortfolioWealth(wallets, allTransactions, investments),
    [wallets, allTransactions, investments],
  );

  const walletBalances = useMemo(
    () => summarizeWalletBalances(wallets, allTransactions, investments),
    [wallets, allTransactions, investments],
  );

  const investmentSummary = useMemo(() => summarizeInvestments(investments), [investments]);

  const profitEntriesTotal = useMemo(
    () =>
      profitEntries.reduce((total, entry) => total + Number(entry.profit_amount), 0),
    [profitEntries],
  );

  return {
    loading,
    error,
    currency,
    planMonthKey,
    setPlanMonthKey,
    monthStartDay,
    monthLabel: month.label,
    planYear,
    monthSummary,
    walletActivity,
    planComparison,
    recentTrend,
    yearlyOverview,
    portfolioSummary,
    walletBalances,
    investmentSummary,
    profitEntries,
    profitEntriesTotal,
    reconciliations,
  };
}
