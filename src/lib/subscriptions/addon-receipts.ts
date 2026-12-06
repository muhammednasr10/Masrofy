export type AddonUnlockReceiptSource = "request_approve" | "admin_unlock" | "manual";

export type AddonUnlockReceipt = {
  id: string;
  user_id: string;
  feature_key: string | null;
  pack_key: string | null;
  amount: number;
  currency: string;
  source: AddonUnlockReceiptSource;
  request_id: string | null;
  created_by: string | null;
  note: string | null;
  created_at: string;
};

export type AddonUnlockReceiptAdminRow = AddonUnlockReceipt & {
  profile_full_name: string | null;
  profile_email: string | null;
};
