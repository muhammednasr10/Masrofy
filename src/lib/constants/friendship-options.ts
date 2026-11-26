export type FriendshipStatus = "pending" | "accepted" | "declined" | "blocked";

export type RelationshipType = "friend" | "spouse" | "child" | "parent" | "sibling";

export const relationshipOptions: Array<{ value: RelationshipType; label: string }> = [
  { value: "friend", label: "صديق" },
  { value: "spouse", label: "زوج / زوجة" },
  { value: "child", label: "ابن / ابنة" },
  { value: "parent", label: "أب / أم" },
  { value: "sibling", label: "أخ / أخت" },
];

export function getRelationshipLabel(relationship: RelationshipType): string {
  return relationshipOptions.find((option) => option.value === relationship)?.label ?? relationship;
}

export function getDependentLink(
  friendship: {
    requester_id: string;
    addressee_id: string;
    dependent_user_id: string | null;
  },
  currentUserId: string,
) {
  const otherUserId =
    friendship.requester_id === currentUserId ? friendship.addressee_id : friendship.requester_id;

  return {
    otherUserId,
    otherIsDependent: friendship.dependent_user_id === otherUserId,
    iAmDependent: friendship.dependent_user_id === currentUserId,
  };
}
