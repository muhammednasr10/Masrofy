"use client";

import { createContext, useContext, useMemo, type ReactNode } from "react";
import { useAddonAccessState } from "@/hooks/useAddonAccessState";
import { useAddonGuideFilters } from "@/hooks/useAddonGuideFilters";
import type { GuideSetupProgress, GuideTourStepDefinition } from "@/lib/guide/types";
import type { ProfileAddonTrial } from "@/lib/subscriptions/addon-trials";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";

type AddonAccessValue = {
  loading: boolean;
  addons: SubscriptionAddon[];
  unlockedKeys: Set<string>;
  trialKeys: Set<string>;
  trials: ProfileAddonTrial[];
  hasUsedTrial: boolean;
  isAdmin: boolean;
  canAccessRoute: (pathname: string) => boolean;
  tourSteps: GuideTourStepDefinition[];
  tourPageGroups: ReturnType<typeof useAddonGuideFilters>["tourPageGroups"];
  featureHints: ReturnType<typeof useAddonGuideFilters>["featureHints"];
  filterSetupProgress: (progress: GuideSetupProgress) => GuideSetupProgress;
  filterTourSteps: (steps: GuideTourStepDefinition[]) => GuideTourStepDefinition[];
  setTrials: (trials: ProfileAddonTrial[]) => void;
};

const AddonAccessContext = createContext<AddonAccessValue | null>(null);

export function AddonAccessProvider({ children }: { children: ReactNode }) {
  const state = useAddonAccessState();
  const filters = useAddonGuideFilters(state.accessInput);

  const value = useMemo<AddonAccessValue>(
    () => ({
      loading: state.loading,
      addons: state.addons,
      unlockedKeys: state.unlockedKeys,
      trialKeys: state.trialKeys,
      trials: state.trials,
      hasUsedTrial: state.hasUsedTrial,
      isAdmin: state.isAdmin,
      setTrials: state.refreshTrials,
      ...filters,
    }),
    [
      filters,
      state.addons,
      state.hasUsedTrial,
      state.isAdmin,
      state.loading,
      state.refreshTrials,
      state.trialKeys,
      state.trials,
      state.unlockedKeys,
    ],
  );

  return (
    <AddonAccessContext.Provider value={value}>{children}</AddonAccessContext.Provider>
  );
}

export function useAddonAccess() {
  const context = useContext(AddonAccessContext);
  if (!context) {
    throw new Error("useAddonAccess must be used within AddonAccessProvider");
  }
  return context;
}
