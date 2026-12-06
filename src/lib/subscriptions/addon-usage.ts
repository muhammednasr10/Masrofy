export type ProfileAddonUsage = {
  user_id: string;
  feature_key: string;
  open_count: number;
  last_opened_at: string;
};

export type AddonUsageSummary = {
  feature_key: string;
  user_count: number;
  open_count: number;
  last_opened_at: string | null;
};
