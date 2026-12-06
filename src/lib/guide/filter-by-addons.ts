import type {
  GuideFeatureHintId,
  GuideSetupProgress,
  GuideTourPageGroup,
  GuideTourStepDefinition,
} from "@/lib/guide/types";
import { GUIDE_FEATURE_HINTS } from "@/lib/guide/feature-hints";
import {
  canAccessAddon,
  findAddonByPath,
  type SubscriptionAddon,
} from "@/lib/subscriptions/addons";

export type AddonAccessInput = {
  addons: SubscriptionAddon[];
  unlockedKeys: Set<string>;
  isAdmin: boolean;
  trialKeys: Set<string>;
};

const ALWAYS_OPEN_ROUTES = new Set([
  "/dashboard",
  "/guide",
  "/plan",
  "/expenses",
  "/wallets",
  "/categories",
  "/account",
  "/subscription-blocked",
]);

export function isRouteOpenWithoutAddon(pathname: string) {
  return ALWAYS_OPEN_ROUTES.has(pathname);
}

export function canAccessGuideRoute(input: AddonAccessInput & { pathname: string }) {
  const path = input.pathname.split("?")[0] || "/";

  if (isRouteOpenWithoutAddon(path)) {
    return true;
  }

  const addon = findAddonByPath(input.addons, path);
  return canAccessAddon({
    addon,
    unlockedKeys: input.unlockedKeys,
    isAdmin: input.isAdmin,
    trialKeys: input.trialKeys,
  });
}

/** Steps whose destination route (or card target page) the user can open. */
export function filterTourStepsForAccess(
  steps: GuideTourStepDefinition[],
  input: AddonAccessInput,
) {
  return steps.filter((step) => {
    if (!canAccessGuideRoute({ pathname: step.route, ...input })) {
      return false;
    }

    // Hub cards like dashboard-card-reports point at locked pages.
    const cardMatch = /^dashboard-card-(.+)$/.exec(step.target);
    if (cardMatch) {
      return canAccessGuideRoute({
        pathname: `/${cardMatch[1]}`,
        ...input,
      });
    }

    if (
      step.target.startsWith("nav-") &&
      step.target !== "nav-more" &&
      step.target !== "nav-primary"
    ) {
      const slug = step.target.replace(/^nav-/, "");
      if (slug && slug !== "dashboard") {
        return canAccessGuideRoute({ pathname: `/${slug}`, ...input });
      }
    }

    return true;
  });
}

export function filterTourPageGroupsForAccess(
  groups: GuideTourPageGroup[],
  steps: GuideTourStepDefinition[],
) {
  const allowedIds = new Set(steps.map((step) => step.id));

  return groups
    .map((group) => ({
      ...group,
      stepIds: group.stepIds.filter((id) => allowedIds.has(id)),
    }))
    .filter((group) => group.stepIds.length > 0);
}

export function filterFeatureHintsForAccess(input: AddonAccessInput) {
  return GUIDE_FEATURE_HINTS.filter((feature) =>
    canAccessGuideRoute({ pathname: feature.href, ...input }),
  );
}

export function filterSetupProgressForAccess(
  progress: GuideSetupProgress,
  input: AddonAccessInput,
): GuideSetupProgress {
  const steps = progress.steps.filter((step) =>
    canAccessGuideRoute({ pathname: step.href, ...input }),
  );
  const completedCount = steps.filter((step) => step.status === "done").length;

  return {
    steps,
    completedCount,
    totalCount: steps.length,
  };
}

export type GuideFeatureHint = { id: GuideFeatureHintId; href: string };
