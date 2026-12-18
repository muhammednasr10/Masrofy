import { getDependentLink } from "@/lib/constants/friendship-options";
import type { Friendship } from "@/lib/types/database";

export function getFriendProfile(friendship: Friendship, currentUserId: string) {
  const isRequester = friendship.requester_id === currentUserId;
  const profile = isRequester ? friendship.addressee : friendship.requester;
  const dependent = getDependentLink(friendship, currentUserId);

  return {
    id: dependent.otherUserId,
    name: profile?.full_name ?? profile?.email ?? "",
    email: profile?.email ?? "",
    relationshipType: friendship.relationship_type,
    iShareWithThem: isRequester
      ? friendship.requester_shares_activity
      : friendship.addressee_shares_activity,
    sharesWithMe: isRequester
      ? friendship.addressee_shares_activity
      : friendship.requester_shares_activity,
    otherIsDependent: dependent.otherIsDependent,
    iAmDependent: dependent.iAmDependent,
  };
}
