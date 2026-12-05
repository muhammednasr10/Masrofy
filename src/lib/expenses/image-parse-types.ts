import type { VoiceCategoryHint } from "@/lib/expenses/voice-parse-types";

export type ImageCategoryHint = VoiceCategoryHint;

export type ParsedImageTransaction = {
  type: "expense" | "income";
  /** null when the amount was unclear — must be reviewed before save. */
  amount: number | null;
  amountNeedsReview: boolean;
  categoryId: string | null;
  categoryName: string | null;
  note: string | null;
  transactionDate: string | null;
  walletName: string | null;
};

export type ImageParseResult = {
  transactions: ParsedImageTransaction[];
  warnings: string[];
};
