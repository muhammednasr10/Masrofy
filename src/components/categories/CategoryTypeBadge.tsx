type CategoryTypeBadgeProps = {
  label: string;
  tone?: "neutral" | "income" | "expense";
};

export default function CategoryTypeBadge({
  label,
  tone = "neutral",
}: CategoryTypeBadgeProps) {
  const toneClass =
    tone === "income"
      ? "bg-emerald-50 text-emerald-700"
      : tone === "expense"
        ? "bg-red-50 text-red-700"
        : "bg-slate-100/80 text-slate-500";

  return (
    <span className={`rounded-md px-2 py-0.5 text-xs font-medium ${toneClass}`}>{label}</span>
  );
}