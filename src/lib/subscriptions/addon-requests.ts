export type AddonUnlockRequestStatus = "pending" | "approved" | "rejected";

export type AddonUnlockRequest = {
  id: string;
  user_id: string;
  feature_key: string | null;
  pack_key: string | null;
  status: AddonUnlockRequestStatus;
  note: string | null;
  created_at: string;
  resolved_at: string | null;
  resolved_by: string | null;
};

export type AddonUnlockRequestAdminRow = AddonUnlockRequest & {
  profile_full_name: string | null;
  profile_email: string | null;
};
