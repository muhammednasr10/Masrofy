import type { GuideTourStepDefinition } from "@/lib/guide/types";

/** Extra highlights for custody / advanced plan / capture (goal + full tours). */
export const GUIDE_EXTRA_TOUR_STEPS: GuideTourStepDefinition[] = [
  {
    id: "wallets-advanced",
    route: "/wallets",
    target: "wallets-advanced",
    allowInteraction: true,
  },
  {
    id: "wallets-custody",
    route: "/wallets",
    target: "wallets-custody",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "wallets-transfer",
    route: "/wallets",
    target: "wallets-transfer",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "wallets-cash-hard-block",
    route: "/wallets",
    target: "wallets-cash-hard-block",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "plan-advanced",
    route: "/plan",
    target: "plan-advanced",
    allowInteraction: true,
    optional: true,
  },
  {
    id: "expenses-capture",
    route: "/expenses",
    target: "expenses-add",
    allowInteraction: true,
    optional: true,
  },
];
