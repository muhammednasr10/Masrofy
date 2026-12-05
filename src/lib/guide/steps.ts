import type {
  GuideFeatureHintId,
  GuideSetupStepDefinition,
  GuideTourStepDefinition,
} from "@/lib/guide/types";

export const GUIDE_SETUP_STEPS: GuideSetupStepDefinition[] = [
  { id: "wallet", kind: "action", href: "/wallets" },
  { id: "categories", kind: "action", href: "/categories" },
  { id: "transaction", kind: "action", href: "/expenses" },
  { id: "plan", kind: "action", href: "/plan" },
  { id: "reports", kind: "learn", href: "/reports" },
];

export const GUIDE_FEATURE_HINTS: Array<{ id: GuideFeatureHintId; href: string }> = [
  { id: "savings", href: "/savings" },
  { id: "debts", href: "/debts" },
  { id: "investments", href: "/investments" },
  { id: "friends", href: "/friends" },
  { id: "voice", href: "/expenses" },
];

/** Ordered product tour. Targets use stable `data-tour` attributes. */
export const GUIDE_TOUR_STEPS: GuideTourStepDefinition[] = [
  {
    id: "dashboard-hub",
    route: "/dashboard",
    target: "dashboard-hub",
  },
  {
    id: "fab-add-expense",
    route: "/dashboard",
    target: "fab-add-expense",
    allowInteraction: true,
  },
  {
    id: "nav-wallets",
    route: "/dashboard",
    target: "nav-wallets",
    allowInteraction: true,
  },
  {
    id: "wallets-add",
    route: "/wallets",
    target: "wallets-add",
    allowInteraction: true,
  },
  {
    id: "nav-categories",
    route: "/categories",
    target: "categories-heading",
  },
  {
    id: "categories-ready",
    route: "/categories",
    target: "categories-import",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "nav-expenses",
    route: "/expenses",
    target: "expenses-heading",
  },
  {
    id: "expenses-add",
    route: "/expenses",
    target: "expenses-add",
    allowInteraction: true,
  },
  {
    id: "expenses-voice",
    route: "/expenses",
    target: "expenses-voice",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "nav-plan",
    route: "/plan",
    target: "plan-heading",
  },
  {
    id: "plan-income",
    route: "/plan",
    target: "plan-income",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "nav-reports",
    route: "/reports",
    target: "reports-heading",
  },
  {
    id: "guide-restart",
    route: "/guide",
    target: "guide-restart-tour",
  },
];
