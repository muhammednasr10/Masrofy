export default function TransactionMetaIcon({
  icon,
  label,
  active,
  detail,
  href,
}: {
  icon: string;
  label: string;
  active: boolean;
  detail?: string | null;
  href?: string;
}) {
  const title = active && detail ? detail : label;
  const className = `relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md text-sm transition ${
    active
      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
      : "bg-slate-50 text-slate-300"
  }`;
  const badge = active ? (
    <span
      className="absolute end-0 top-0 h-2 w-2 rounded-full bg-amber-500 ring-2 ring-white"
      aria-hidden
    />
  ) : null;

  if (href && active) {
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className={className}
        aria-label={label}
        title={title}
      >
        <span aria-hidden>{icon}</span>
        {badge}
      </a>
    );
  }

  return (
    <span className={className} aria-label={label} title={title}>
      <span aria-hidden>{icon}</span>
      {badge}
    </span>
  );
}