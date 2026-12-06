import type { BuildHubCardsInput } from "@/lib/dashboard/hub-cards/build-input";
import {
  buildAccountCard,
  buildCategoriesCard,
  buildExpensesCard,
  buildPlanCard,
  buildReportsCard,
  buildWalletsCard,
} from "@/lib/dashboard/hub-cards/core-cards";
import {
  buildDebtsCard,
  buildFriendsCard,
  buildInvestmentsCard,
  buildSavingsCard,
} from "@/lib/dashboard/hub-cards/extra-cards";
import type { DashboardHubCard } from "@/lib/dashboard/hub-cards/types";

export type { BuildHubCardsInput } from "@/lib/dashboard/hub-cards/build-input";

export function buildDashboardHubCards(input: BuildHubCardsInput): DashboardHubCard[] {
  return [
    buildPlanCard(input),
    buildExpensesCard(input),
    buildWalletsCard(input),
    buildReportsCard(input),
    buildInvestmentsCard(input),
    buildSavingsCard(input),
    buildDebtsCard(input),
    buildCategoriesCard(input),
    buildFriendsCard(input),
    buildAccountCard(input),
  ];
}
