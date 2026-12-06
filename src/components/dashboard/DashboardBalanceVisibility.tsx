"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import RevealBalancesPasswordModal from "@/components/dashboard/RevealBalancesPasswordModal";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import {
  BALANCE_PRIVACY_CHANGED_EVENT,
  loadBalancesVisible,
  loadRequirePasswordForBalances,
  saveBalancesVisible,
} from "@/lib/dashboard/balance-visibility-prefs";

export const BALANCE_MASK = "••••••";

type DashboardBalanceVisibilityContextValue = {
  balancesVisible: boolean;
  requirePassword: boolean;
  toggleBalances: () => void;
  maskBalance: (value: string, sensitive?: boolean) => string;
};

const DashboardBalanceVisibilityContext =
  createContext<DashboardBalanceVisibilityContextValue | null>(null);

export function DashboardBalanceVisibilityProvider({ children }: { children: ReactNode }) {
  const [balancesVisible, setBalancesVisible] = useState(false);
  const [requirePassword, setRequirePassword] = useState(false);
  const [passwordPromptOpen, setPasswordPromptOpen] = useState(false);

  useEffect(() => {
    setBalancesVisible(loadBalancesVisible());
    setRequirePassword(loadRequirePasswordForBalances());

    function syncFromStorage() {
      setBalancesVisible(loadBalancesVisible());
      setRequirePassword(loadRequirePasswordForBalances());
    }

    window.addEventListener(BALANCE_PRIVACY_CHANGED_EVENT, syncFromStorage);
    window.addEventListener("storage", syncFromStorage);

    return () => {
      window.removeEventListener(BALANCE_PRIVACY_CHANGED_EVENT, syncFromStorage);
      window.removeEventListener("storage", syncFromStorage);
    };
  }, []);

  const revealBalances = useCallback(() => {
    setBalancesVisible(true);
    saveBalancesVisible(true);
    setPasswordPromptOpen(false);
  }, []);

  const hideBalances = useCallback(() => {
    setBalancesVisible(false);
    saveBalancesVisible(false);
  }, []);

  const toggleBalances = useCallback(() => {
    if (balancesVisible) {
      hideBalances();
      return;
    }

    if (requirePassword) {
      setPasswordPromptOpen(true);
      return;
    }

    revealBalances();
  }, [balancesVisible, hideBalances, requirePassword, revealBalances]);

  const maskBalance = useCallback(
    (value: string, sensitive = true) => {
      if (!sensitive || balancesVisible) {
        return value;
      }

      return BALANCE_MASK;
    },
    [balancesVisible],
  );

  const value = useMemo(
    () => ({
      balancesVisible,
      requirePassword,
      toggleBalances,
      maskBalance,
    }),
    [balancesVisible, requirePassword, toggleBalances, maskBalance],
  );

  return (
    <DashboardBalanceVisibilityContext.Provider value={value}>
      {children}
      {passwordPromptOpen ? (
        <RevealBalancesPasswordModal
          onClose={() => setPasswordPromptOpen(false)}
          onSuccess={revealBalances}
        />
      ) : null}
    </DashboardBalanceVisibilityContext.Provider>
  );
}

export function useDashboardBalanceVisibility() {
  const context = useContext(DashboardBalanceVisibilityContext);

  if (!context) {
    throw new Error(
      "useDashboardBalanceVisibility must be used within DashboardBalanceVisibilityProvider",
    );
  }

  return context;
}

export function DashboardBalanceToggleButton() {
  const t = useTranslations();
  const { balancesVisible, toggleBalances } = useDashboardBalanceVisibility();

  const label = balancesVisible ? t("dashboard.hideBalances") : t("dashboard.showBalances");

  return (
    <button
      type="button"
      onClick={toggleBalances}
      aria-label={label}
      aria-pressed={balancesVisible}
      title={label}
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-base text-slate-700 transition hover:bg-slate-50"
    >
      <span aria-hidden>{balancesVisible ? "🙈" : "👁️"}</span>
    </button>
  );
}
