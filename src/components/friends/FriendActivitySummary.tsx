import { useTranslations } from "@/components/i18n/LocaleProvider";
import { getRelationshipLabel } from "@/lib/constants/friendship-options";
import StatCard from "@/components/ui/StatCard";
import { getHouseholdFriendId } from "@/lib/friends/household";
import type { FriendActivity } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";

type FriendActivitySummaryProps = {
  activity: FriendActivity;
  currency: string;
  myMonthExpenses?: number;
  myMonthIncome?: number;
};

export default function FriendActivitySummary({
  activity,
  currency,
  myMonthExpenses = 0,
  myMonthIncome = 0,
}: FriendActivitySummaryProps) {
  const t = useTranslations();
  const isHousehold = getHouseholdFriendId() === activity.friend_id;
  const partnerExpenses = Number(activity.month_expenses) || 0;
  const partnerIncome = Number(activity.month_income) || 0;

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">{t("friends.activityTitle")}</h3>
      <p className="mt-1 text-sm text-slate-500">
        {activity.full_name ?? t("friends.userFallback")} •{" "}
        {getRelationshipLabel(activity.relationship_type, t)}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatCard
          title={t("friends.expenses")}
          value={formatCurrency(partnerExpenses, currency)}
        />
        <StatCard title={t("friends.income")} value={formatCurrency(partnerIncome, currency)} />
        <StatCard title={t("friends.operations")} value={String(activity.month_transactions)} />
      </div>
      {isHousehold ? (
        <div className="mt-4 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <p className="font-medium">{t("friends.householdSum")}</p>
          <p className="mt-1">
            {t("friends.householdLine", {
              expenses: formatCurrency(myMonthExpenses + partnerExpenses, currency),
              income: formatCurrency(myMonthIncome + partnerIncome, currency),
            })}
          </p>
        </div>
      ) : null}
    </section>
  );
}
