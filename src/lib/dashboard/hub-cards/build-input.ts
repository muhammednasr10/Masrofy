import type { Translator } from "@/i18n/translate";
import type { DashboardData } from "@/lib/dashboard/loader";

export type BuildHubCardsInput = {
  data: DashboardData;
  t: Translator;
  money: (value: number) => string;
};
