"use client";

import { useCallback, useMemo } from "react";
import {
  canAccessGuideRoute,
  filterFeatureHintsForAccess,
  filterSetupProgressForAccess,
  filterTourPageGroupsForAccess,
  filterTourStepsForAccess,
  type AddonAccessInput,
} from "@/lib/guide/filter-by-addons";
import { GUIDE_TOUR_PAGE_GROUPS, GUIDE_TOUR_STEPS } from "@/lib/guide/steps";
import type { GuideSetupProgress, GuideTourStepDefinition } from "@/lib/guide/types";

export function useAddonGuideFilters(accessInput: AddonAccessInput) {
  const canAccessRoute = useCallback(
    (pathname: string) => canAccessGuideRoute({ pathname, ...accessInput }),
    [accessInput],
  );

  const tourSteps = useMemo(
    () => filterTourStepsForAccess(GUIDE_TOUR_STEPS, accessInput),
    [accessInput],
  );

  const tourPageGroups = useMemo(
    () => filterTourPageGroupsForAccess(GUIDE_TOUR_PAGE_GROUPS, tourSteps),
    [tourSteps],
  );

  const featureHints = useMemo(
    () => filterFeatureHintsForAccess(accessInput),
    [accessInput],
  );

  const filterSetupProgress = useCallback(
    (progress: GuideSetupProgress) => filterSetupProgressForAccess(progress, accessInput),
    [accessInput],
  );

  const filterTourSteps = useCallback(
    (steps: GuideTourStepDefinition[]) => filterTourStepsForAccess(steps, accessInput),
    [accessInput],
  );

  return {
    canAccessRoute,
    tourSteps,
    tourPageGroups,
    featureHints,
    filterSetupProgress,
    filterTourSteps,
  };
}
