export type VoiceCategoryHint = {
  id: string;
  name: string;
  parent_category_id?: string | null;
  flow?: "income" | "expense" | null;
  special_key?: string | null;
};

export type ParsedVoiceTransaction = {
  type: "expense" | "income";
  amount: number;
  categoryId: string | null;
  categoryName: string | null;
  note: string | null;
  transactionDate?: string | null;
};

export type VoiceParseResult = {
  transcript: string;
  transactions: ParsedVoiceTransaction[];
};
