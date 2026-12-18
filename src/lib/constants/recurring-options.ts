import type { RecurringFrequency } from "@/lib/types/database";

export const recurringFrequencyOptions: Array<{
  value: RecurringFrequency;
  labelKey: "recurring.weekly" | "recurring.monthly" | "recurring.yearly";
}> = [
  { value: "weekly", labelKey: "recurring.weekly" },
  { value: "monthly", labelKey: "recurring.monthly" },
  { value: "yearly", labelKey: "recurring.yearly" },
];
