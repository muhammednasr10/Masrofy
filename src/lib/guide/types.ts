export type GuideSetupStepId =
  | "wallet"
  | "categories"
  | "transaction"
  | "plan"
  | "reports";

export type GuideSetupStepKind = "action" | "learn";

export type GuideSetupStepStatus = "todo" | "done";

export type GuideSetupStepDefinition = {
  id: GuideSetupStepId;
  kind: GuideSetupStepKind;
  href: string;
};

export type GuideSetupProgress = {
  steps: Array<{
    id: GuideSetupStepId;
    kind: GuideSetupStepKind;
    href: string;
    status: GuideSetupStepStatus;
  }>;
  completedCount: number;
  totalCount: number;
};

export type GuideFeatureHintId =
  | "savings"
  | "debts"
  | "investments"
  | "friends"
  | "voice";

export type GuideTourStepId =
  | "dashboard-hub"
  | "fab-add-expense"
  | "nav-wallets"
  | "wallets-add"
  | "nav-categories"
  | "categories-ready"
  | "nav-expenses"
  | "expenses-add"
  | "expenses-voice"
  | "nav-plan"
  | "plan-income"
  | "nav-reports"
  | "guide-restart";

export type GuideTourStepDefinition = {
  id: GuideTourStepId;
  route: string;
  target: string;
  /** When true, the highlighted control stays clickable ("جرّب الآن"). */
  allowInteraction?: boolean;
  /** Skip quietly if the target never appears (e.g. voice button missing). */
  optional?: boolean;
};

export type GuideProfileFlags = {
  guide_welcome_seen: boolean;
  guide_tour_completed: boolean;
  guide_reports_ack: boolean;
  onboarding_completed: boolean;
};
