import { useTranslations } from "@/components/i18n/LocaleProvider";

export type PlanAutoSaveStatus = "idle" | "saving" | "saved" | "error";

export default function PlanAutoSaveHint({ status }: { status: PlanAutoSaveStatus }) {
  const t = useTranslations();

  if (status === "idle") {
    return null;
  }

  const label =
    status === "saving"
      ? t("plan.autoSaving")
      : status === "saved"
        ? t("plan.autoSaved")
        : t("plan.autoSaveFailed");

  const className =
    status === "saving"
      ? "text-slate-500"
      : status === "saved"
        ? "text-emerald-700"
        : "text-red-600";

  return <p className={`text-xs font-medium ${className}`}>{label}</p>;
}
