import { GUIDE_EXTRA_TOUR_STEPS } from "@/lib/guide/extra-tour-steps";
import type { GuideTourPageGroup, GuideTourStepDefinition } from "@/lib/guide/types";

/**
 * Full product tour — starts at home, then walks each major page with
 * multiple element-level highlights. Prefer checklist + goal tours for new users.
 */
const GUIDE_TOUR_CORE_STEPS: GuideTourStepDefinition[] = [
  // 1) Home
  { id: "dashboard-hub", route: "/dashboard", target: "dashboard-hub" },
  {
    id: "month-switcher",
    route: "/dashboard",
    target: "month-switcher",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "dashboard-spend-left",
    route: "/dashboard",
    target: "dashboard-spend-left",
    optional: true,
  },
  {
    id: "dashboard-card-plan",
    route: "/dashboard",
    target: "dashboard-card-plan",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "dashboard-card-expenses",
    route: "/dashboard",
    target: "dashboard-card-expenses",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "dashboard-card-wallets",
    route: "/dashboard",
    target: "dashboard-card-wallets",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "dashboard-card-reports",
    route: "/dashboard",
    target: "dashboard-card-reports",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "header-alerts",
    route: "/dashboard",
    target: "header-alerts",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "fab-add-expense",
    route: "/dashboard",
    target: "fab-add-expense",
    allowInteraction: true,
  },
  {
    id: "nav-primary",
    route: "/dashboard",
    target: "nav-primary",
    optional: true,
  },

  // 2) Wallets
  {
    id: "nav-wallets",
    route: "/dashboard",
    target: "nav-wallets",
    allowInteraction: true,
  },
  {
    id: "wallets-summary",
    route: "/wallets",
    target: "wallets-summary",
    optional: true,
  },
  {
    id: "wallets-toolbar",
    route: "/wallets",
    target: "wallets-toolbar",
    optional: true,
  },
  {
    id: "wallets-add",
    route: "/wallets",
    target: "wallets-add",
    allowInteraction: true,
  },
  {
    id: "wallets-list",
    route: "/wallets",
    target: "wallets-list",
    optional: true,
  },

  // 3) Categories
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
    id: "categories-add",
    route: "/categories",
    target: "categories-add",
    allowInteraction: true,
    optional: true,
  },

  // 4) Expenses
  {
    id: "nav-expenses",
    route: "/expenses",
    target: "expenses-heading",
  },
  {
    id: "expenses-tabs",
    route: "/expenses",
    target: "expenses-tabs",
    optional: true,
  },
  {
    id: "expenses-add",
    route: "/expenses",
    target: "expenses-add",
    allowInteraction: true,
  },

  // 5) Plan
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
    id: "plan-expenses",
    route: "/plan",
    target: "plan-expenses",
    allowInteraction: true,
    optional: true,
  },

  // 6) Reports
  {
    id: "nav-reports",
    route: "/reports",
    target: "reports-heading",
  },

  // 7) More pages
  {
    id: "nav-more",
    route: "/dashboard",
    target: "nav-more",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "investments-heading",
    route: "/investments",
    target: "investments-heading",
    optional: true,
  },
  {
    id: "savings-heading",
    route: "/savings",
    target: "savings-heading",
    optional: true,
  },
  {
    id: "debts-heading",
    route: "/debts",
    target: "debts-heading",
    optional: true,
  },
  {
    id: "friends-heading",
    route: "/friends",
    target: "friends-heading",
    optional: true,
  },
  {
    id: "account-heading",
    route: "/account",
    target: "account-heading",
    optional: true,
  },

  // 8) Guide end
  {
    id: "guide-restart",
    route: "/guide",
    target: "guide-restart-tour",
  },
];

export const GUIDE_TOUR_STEPS: GuideTourStepDefinition[] = [
  ...GUIDE_TOUR_CORE_STEPS,
  ...GUIDE_EXTRA_TOUR_STEPS.filter(
    (extra) => !GUIDE_TOUR_CORE_STEPS.some((step) => step.id === extra.id),
  ),
];

export const GUIDE_TOUR_PAGE_GROUPS: GuideTourPageGroup[] = [
  {
    id: "dashboard",
    route: "/dashboard",
    stepIds: [
      "dashboard-hub",
      "month-switcher",
      "dashboard-spend-left",
      "dashboard-card-plan",
      "dashboard-card-expenses",
      "dashboard-card-wallets",
      "dashboard-card-reports",
      "header-alerts",
      "fab-add-expense",
      "nav-primary",
    ],
  },
  {
    id: "wallets",
    route: "/wallets",
    stepIds: [
      "nav-wallets",
      "wallets-summary",
      "wallets-toolbar",
      "wallets-add",
      "wallets-list",
      "wallets-advanced",
      "wallets-custody",
      "wallets-transfer",
      "wallets-cash-hard-block",
    ],
  },
  {
    id: "categories",
    route: "/categories",
    stepIds: ["nav-categories", "categories-ready", "categories-add"],
  },
  {
    id: "expenses",
    route: "/expenses",
    stepIds: ["nav-expenses", "expenses-tabs", "expenses-add", "expenses-capture"],
  },
  {
    id: "plan",
    route: "/plan",
    stepIds: ["nav-plan", "plan-income", "plan-expenses", "plan-advanced"],
  },
  {
    id: "reports",
    route: "/reports",
    stepIds: ["nav-reports"],
  },
  {
    id: "more",
    route: "/dashboard",
    stepIds: [
      "nav-more",
      "investments-heading",
      "savings-heading",
      "debts-heading",
      "friends-heading",
      "account-heading",
    ],
  },
  {
    id: "guide",
    route: "/guide",
    stepIds: ["guide-restart"],
  },
];
