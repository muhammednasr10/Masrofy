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
  const isHousehold = getHouseholdFriendId() === activity.friend_id;
  const partnerExpenses = Number(activity.month_expenses) || 0;
  const partnerIncome = Number(activity.month_income) || 0;

  return (
    <section className="rounded-3xl border border-white bg-white p-6 shadow-sm">
      <h3 className="text-lg font-semibold text-slate-900">ملخص الشهر</h3>
      <p className="mt-1 text-sm text-slate-500">
        {activity.full_name ?? "مستخدم"} •{" "}
        {getRelationshipLabel(activity.relationship_type)}
      </p>
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <StatCard
          title="مصروفات"
          value={formatCurrency(partnerExpenses, currency)}
        />
        <StatCard title="دخل" value={formatCurrency(partnerIncome, currency)} />
        <StatCard title="عمليات" value={String(activity.month_transactions)} />
      </div>
      {isHousehold ? (
        <div className="mt-4 rounded-2xl bg-sky-50 px-4 py-3 text-sm text-sky-950">
          <p className="font-medium">خطة الأسرة (مجموعكما)</p>
          <p className="mt-1">
            مصروف {formatCurrency(myMonthExpenses + partnerExpenses, currency)} · دخل{" "}
            {formatCurrency(myMonthIncome + partnerIncome, currency)}
          </p>
        </div>
      ) : null}
    </section>
  );
}
