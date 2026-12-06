"use client";

import {
  createContext,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import type { DashboardAlert } from "@/lib/alerts/dashboard";
import type { DuePlanLine } from "@/lib/plan/expected-day";
import type { RecurringTransaction } from "@/lib/types/database";
import { useAlertsLoader } from "@/hooks/useAlertsLoader";
import { useAlertsPlanDueActions } from "@/hooks/useAlertsPlanDueActions";
import { useAlertsRecurringActions } from "@/hooks/useAlertsRecurringActions";

export type AlertsPanelSource = "header" | "fab";

type AlertsContextValue = {
  alerts: DashboardAlert[];
  dueRecurrings: RecurringTransaction[];
  duePlanLines: DuePlanLine[];
  currency: string;
  walletNames: Record<string, string>;
  actingId: string | null;
  actionError: string | null;
  totalCount: number;
  panelSource: AlertsPanelSource | null;
  openPanel: (source: AlertsPanelSource) => void;
  closePanel: () => void;
  togglePanel: (source: AlertsPanelSource) => void;
  registerDue: (recurring: RecurringTransaction) => Promise<void>;
  skipDue: (recurring: RecurringTransaction) => Promise<void>;
  confirmPlanDue: (line: DuePlanLine) => Promise<void>;
  dismissPlanDue: (line: DuePlanLine) => Promise<void>;
  reload: () => Promise<void>;
};

const AlertsContext = createContext<AlertsContextValue | null>(null);

export function AlertsProvider({ children }: { children: ReactNode }) {
  const loader = useAlertsLoader();
  const recurring = useAlertsRecurringActions(loader.loadAlerts);
  const planDue = useAlertsPlanDueActions({
    setDuePlanLines: loader.setDuePlanLines,
    setActingId: recurring.setActingId,
    setActionError: recurring.setActionError,
  });
  const [panelSource, setPanelSource] = useState<AlertsPanelSource | null>(null);

  const totalCount =
    loader.alerts.length + loader.dueRecurrings.length + loader.duePlanLines.length;

  const value = useMemo<AlertsContextValue>(
    () => ({
      alerts: loader.alerts,
      dueRecurrings: loader.dueRecurrings,
      duePlanLines: loader.duePlanLines,
      currency: loader.currency,
      walletNames: loader.walletNames,
      actingId: recurring.actingId,
      actionError: recurring.actionError,
      totalCount,
      panelSource,
      openPanel: (source) => setPanelSource(source),
      closePanel: () => setPanelSource(null),
      togglePanel: (source) =>
        setPanelSource((current) => (current === source ? null : source)),
      registerDue: recurring.registerDue,
      skipDue: recurring.skipDue,
      confirmPlanDue: planDue.confirmPlanDue,
      dismissPlanDue: planDue.dismissPlanDue,
      reload: loader.loadAlerts,
    }),
    [
      loader.alerts,
      loader.currency,
      loader.duePlanLines,
      loader.dueRecurrings,
      loader.loadAlerts,
      loader.walletNames,
      planDue.confirmPlanDue,
      planDue.dismissPlanDue,
      panelSource,
      recurring.actionError,
      recurring.actingId,
      recurring.registerDue,
      recurring.skipDue,
      totalCount,
    ],
  );

  return <AlertsContext.Provider value={value}>{children}</AlertsContext.Provider>;
}

export function useAlerts() {
  const context = useContext(AlertsContext);

  if (!context) {
    throw new Error("useAlerts must be used within AlertsProvider");
  }

  return context;
}
