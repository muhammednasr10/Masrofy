export type DashboardHubStat = {
  label: string;
  value: string;
  tone?: "default" | "good" | "bad";
};

export type DashboardHubCard = {
  href: string;
  icon: string;
  title: string;
  description: string;
  primaryValue?: string;
  secondaryValue?: string;
  stats?: DashboardHubStat[];
  tone: "emerald" | "red" | "indigo" | "amber" | "slate" | "sky";
  tourTarget?: string;
  locked?: boolean;
};

export function hubTourTarget(href: string) {
  const slug = href.replace(/^\//, "");
  return slug ? `dashboard-card-${slug}` : undefined;
}
