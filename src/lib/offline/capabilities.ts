/** What the offline queue currently supports — keep the banner honest. */
export const OFFLINE_CAPABILITIES = {
  ar: [
    "إضافة وتعديل وحذف المصروفات/الدخل",
    "تحويل بين المحافظ (هيترفع عند عودة النت)",
  ],
  en: [
    "Add, edit, and delete expenses/income",
    "Wallet transfers (sync when back online)",
  ],
} as const;

export const OFFLINE_NOT_YET = {
  ar: ["الأمانات والديون", "الاستيراد والتقارير", "طلبات الاشتراك والإضافات"],
  en: ["Custody and debts", "Import and reports", "Subscription and addon requests"],
} as const;
