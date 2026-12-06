import type { GuideFeatureHintId } from "@/lib/guide/types";

export const GUIDE_FEATURE_HINTS: Array<{ id: GuideFeatureHintId; href: string }> = [
  { id: "savings", href: "/savings" },
  { id: "debts", href: "/debts" },
  { id: "investments", href: "/investments" },
  { id: "friends", href: "/friends" },
  { id: "voice", href: "/expenses" },
];
