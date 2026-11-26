export type PlanAutoSaveStatus = "idle" | "saving" | "saved" | "error";

export default function PlanAutoSaveHint({ status }: { status: PlanAutoSaveStatus }) {
  if (status === "idle") {
    return null;
  }

  const label =
    status === "saving"
      ? "بيتحفظ تلقائي..."
      : status === "saved"
        ? "اتحفظ تلقائي"
        : "الحفظ التلقائي فشل";

  const className =
    status === "saving"
      ? "text-slate-500"
      : status === "saved"
        ? "text-emerald-700"
        : "text-red-600";

  return <p className={`text-xs font-medium ${className}`}>{label}</p>;
}
