/**
 * Mirrors supabase/migrations/057_security_perf_hardening.sql
 * `guard_friendship_update` so client code and tests stay aligned.
 */

export type FriendshipUpdateRow = {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "declined" | "blocked";
  requester_shares_activity: boolean;
  addressee_shares_activity: boolean;
  dependent_user_id: string | null;
};

export type FriendshipUpdateGuardResult =
  | { ok: true }
  | { ok: false; reason: string };

export function guardFriendshipUpdate(
  actorId: string,
  oldRow: FriendshipUpdateRow,
  newRow: FriendshipUpdateRow,
): FriendshipUpdateGuardResult {
  if (
    newRow.id !== oldRow.id ||
    newRow.requester_id !== oldRow.requester_id ||
    newRow.addressee_id !== oldRow.addressee_id
  ) {
    return { ok: false, reason: "friendship_identity_immutable" };
  }

  if (
    newRow.requester_shares_activity !== oldRow.requester_shares_activity &&
    actorId !== oldRow.requester_id
  ) {
    return { ok: false, reason: "friendship_share_not_owned" };
  }

  if (
    newRow.addressee_shares_activity !== oldRow.addressee_shares_activity &&
    actorId !== oldRow.addressee_id
  ) {
    return { ok: false, reason: "friendship_share_not_owned" };
  }

  if (newRow.status !== oldRow.status) {
    if (oldRow.status === "pending" && (newRow.status === "accepted" || newRow.status === "declined")) {
      if (actorId !== oldRow.addressee_id) {
        return { ok: false, reason: "friendship_status_not_allowed" };
      }
    } else if (
      (oldRow.status === "pending" || oldRow.status === "accepted") &&
      newRow.status === "blocked"
    ) {
      // either party may block
    } else {
      return { ok: false, reason: "friendship_status_not_allowed" };
    }
  }

  if (newRow.dependent_user_id !== oldRow.dependent_user_id) {
    if (newRow.dependent_user_id === null) {
      // either party may clear
    } else if (
      newRow.dependent_user_id === actorId &&
      (newRow.dependent_user_id === oldRow.requester_id ||
        newRow.dependent_user_id === oldRow.addressee_id)
    ) {
      // only self-mark as dependent
    } else {
      return { ok: false, reason: "friendship_dependent_not_allowed" };
    }
  }

  return { ok: true };
}
