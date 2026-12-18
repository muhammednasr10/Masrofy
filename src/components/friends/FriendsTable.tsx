import { useState } from "react";
import { relationshipOptions } from "@/lib/constants/friendship-options";
import { getFriendProfile } from "@/lib/friends/display";
import {
  getHouseholdFriendId,
  setHouseholdFriendId,
} from "@/lib/friends/household";
import type { Friendship, RelationshipType } from "@/lib/types/database";

type FriendsTableProps = {
  friendships: Friendship[];
  currentUserId: string;
  selectedFriendId: string;
  pendingShareBack: Record<string, boolean>;
  onSelectFriend: (friendId: string) => void;
  onViewActivity: (friendId: string) => void;
  onRelationshipChange: (friendshipId: string, relationshipType: RelationshipType) => void;
  onShareChange: (friendship: Friendship, share: boolean) => void;
  onPendingShareBackChange: (friendshipId: string, share: boolean) => void;
  onRespond: (
    friendshipId: string,
    status: "accepted" | "declined",
    shareBack?: boolean,
  ) => void;
};

export default function FriendsTable({
  friendships,
  currentUserId,
  selectedFriendId,
  pendingShareBack,
  onSelectFriend,
  onViewActivity,
  onRelationshipChange,
  onShareChange,
  onPendingShareBackChange,
  onRespond,
}: FriendsTableProps) {
  const [householdFriendId, setHouseholdFriendIdState] = useState(() => getHouseholdFriendId());

  if (friendships.length === 0) {
    return (
      <p className="rounded-2xl border border-dashed border-slate-200 bg-slate-50 px-4 py-6 text-center text-sm text-slate-500">
        مفيش علاقات لسه. اضغط «إضافة علاقة جديدة» فوق.
      </p>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[820px] text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-slate-500">
            <th className="px-2 py-3 text-center font-medium">الاسم</th>
            <th className="px-2 py-3 text-center font-medium">نوع العلاقة</th>
            <th className="px-2 py-3 text-center font-medium">مشاركة ملخصي</th>
            <th className="px-2 py-3 text-center font-medium">يشوفني؟</th>
            <th className="px-2 py-3 text-center font-medium">الحالة</th>
            <th className="px-2 py-3 text-center font-medium">إجراءات</th>
          </tr>
        </thead>
        <tbody>
          {friendships.map((friendship) => {
            const friend = getFriendProfile(friendship, currentUserId);
            const isIncomingPending =
              friendship.status === "pending" && friendship.addressee_id === currentUserId;
            const isOutgoingPending =
              friendship.status === "pending" && friendship.requester_id === currentUserId;
            const isAccepted = friendship.status === "accepted";
            const isSelected = selectedFriendId === friend.id;

            return (
              <tr
                key={friendship.id}
                className={`border-b border-slate-100 last:border-0 ${
                  isSelected ? "bg-emerald-50/60" : ""
                }`}
              >
                <td className="px-2 py-3 text-center font-medium text-slate-900">{friend.name}</td>
                <td className="px-2 py-3 text-center">
                  {isAccepted ? (
                    <select
                      value={friendship.relationship_type}
                      onChange={(event) =>
                        onRelationshipChange(
                          friendship.id,
                          event.target.value as RelationshipType,
                        )
                      }
                      className="rounded-xl border border-slate-200 bg-white px-2 py-1.5 text-sm outline-none focus:border-emerald-500"
                    >
                      {relationshipOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <span className="text-slate-600">{friend.relationshipLabel}</span>
                  )}
                </td>
                <td className="px-2 py-3 text-center">
                  {isAccepted ? (
                    <input
                      type="checkbox"
                      checked={friend.iShareWithThem}
                      onChange={(event) => onShareChange(friendship, event.target.checked)}
                      title="اسمح له يشوف ملخص حسابك ومصروفاتك ومعاملاتك"
                      aria-label="مشاركة ملخصي"
                    />
                  ) : isIncomingPending ? (
                    <input
                      type="checkbox"
                      checked={Boolean(pendingShareBack[friendship.id])}
                      onChange={(event) =>
                        onPendingShareBackChange(friendship.id, event.target.checked)
                      }
                      title="اسمح له يشوف ملخص حسابك ومصروفاتك ومعاملاتك"
                      aria-label="مشاركة ملخصي عند القبول"
                    />
                  ) : (
                    <span className="text-slate-400">{friend.iShareWithThem ? "نعم" : "لا"}</span>
                  )}
                </td>
                <td className="px-2 py-3 text-center text-slate-600">
                  {isAccepted ? (friend.sharesWithMe ? "نعم" : "لا") : "—"}
                </td>
                <td className="px-2 py-3 text-center">
                  {isAccepted ? (
                    <span className="rounded-full bg-emerald-100 px-2 py-1 text-xs text-emerald-800">
                      مقبولة
                    </span>
                  ) : isIncomingPending ? (
                    <span className="rounded-full bg-amber-100 px-2 py-1 text-xs text-amber-800">
                      واردة
                    </span>
                  ) : isOutgoingPending ? (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                      بانتظار القبول
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">
                      {friendship.status}
                    </span>
                  )}
                </td>
                <td className="px-2 py-3 text-center">
                  <div className="flex flex-wrap justify-center gap-2">
                    {isIncomingPending ? (
                      <>
                        <button
                          type="button"
                          onClick={() =>
                            onRespond(
                              friendship.id,
                              "accepted",
                              Boolean(pendingShareBack[friendship.id]),
                            )
                          }
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          قبول
                        </button>
                        <button
                          type="button"
                          onClick={() => onRespond(friendship.id, "declined")}
                          className="rounded-xl bg-white px-3 py-1.5 text-xs font-medium text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"
                        >
                          رفض
                        </button>
                      </>
                    ) : null}

                    {isAccepted ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onSelectFriend(friend.id)}
                          className="rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-emerald-700"
                        >
                          تحويل
                        </button>
                        {friend.sharesWithMe ? (
                          <button
                            type="button"
                            onClick={() => onViewActivity(friend.id)}
                            className="rounded-xl bg-white px-3 py-1.5 text-xs font-medium text-emerald-700 ring-1 ring-emerald-200 hover:bg-emerald-50"
                          >
                            متابعة
                          </button>
                        ) : null}
                        <button
                          type="button"
                          onClick={() => {
                            const next =
                              householdFriendId === friend.id ? null : friend.id;
                            setHouseholdFriendId(next);
                            setHouseholdFriendIdState(next);
                          }}
                          className={`rounded-xl px-3 py-1.5 text-xs font-medium ring-1 ${
                            householdFriendId === friend.id
                              ? "bg-sky-600 text-white ring-sky-600"
                              : "bg-white text-sky-800 ring-sky-200 hover:bg-sky-50"
                          }`}
                        >
                          {householdFriendId === friend.id ? "شريك الأسرة ✓" : "خطة أسرة"}
                        </button>
                      </>
                    ) : null}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
