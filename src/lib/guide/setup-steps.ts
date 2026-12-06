import type {
  GuideSetupStepDefinition,
  GuideSetupStepId,
  GuideTourStepDefinition,
} from "@/lib/guide/types";

export const GUIDE_SETUP_STEPS: GuideSetupStepDefinition[] = [
  { id: "wallet", kind: "action", href: "/wallets" },
  { id: "categories", kind: "action", href: "/categories" },
  { id: "transaction", kind: "action", href: "/expenses" },
  { id: "plan", kind: "action", href: "/plan" },
  { id: "reports", kind: "learn", href: "/reports" },
];

/** Short highlight tours for revisiting a setup step (done or not). */
export const GUIDE_SETUP_HIGHLIGHTS: Record<GuideSetupStepId, GuideTourStepDefinition[]> = {
  wallet: [
    {
      id: "wallets-summary",
      route: "/wallets",
      target: "wallets-summary",
      optional: true,
    },
    {
      id: "wallets-add",
      route: "/wallets",
      target: "wallets-add",
      allowInteraction: true,
    },
  ],
  categories: [
    {
      id: "categories-heading",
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
      id: "categories-add",
      route: "/categories",
      target: "categories-add",
      allowInteraction: true,
      optional: true,
    },
  ],
  transaction: [
    {
      id: "expenses-heading",
      route: "/expenses",
      target: "expenses-heading",
    },
    {
      id: "expenses-add",
      route: "/expenses",
      target: "expenses-add",
      allowInteraction: true,
    },
  ],
  plan: [
    {
      id: "plan-heading",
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
      id: "plan-expenses",
      route: "/plan",
      target: "plan-expenses",
      allowInteraction: true,
      optional: true,
    },
  ],
  reports: [
    {
      id: "reports-heading",
      route: "/reports",
      target: "reports-heading",
    },
  ],
};
