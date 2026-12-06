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

/** Stable id for i18n keys: guide.tour.<id>.title|body */
export type GuideTourStepId = string;

export type GuideTourStepDefinition = {
  id: GuideTourStepId;
  route: string;
  target: string;
  /** When true, the highlighted control stays clickable ("جرّب الآن"). */
  allowInteraction?: boolean;
  /** Skip quietly if the target never appears (e.g. voice button missing). */
  optional?: boolean;
};

export type GuideTourPageGroup = {
  id: string;
  route: string;
  stepIds: string[];
};

export type GuideProfileFlags = {
  guide_welcome_seen: boolean;
  guide_tour_completed: boolean;
  guide_reports_ack: boolean;
  onboarding_completed: boolean;
};
