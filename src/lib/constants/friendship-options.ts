export type FriendshipStatus = "pending" | "accepted" | "declined" | "blocked";

export type RelationshipType = "friend" | "spouse" | "child" | "parent" | "sibling";

export const relationshipOptions: Array<{
  value: RelationshipType;
  labelKey:
    | "friends.relFriend"
    | "friends.relSpouse"
    | "friends.relChild"
    | "friends.relParent"
    | "friends.relSibling";
}> = [
  { value: "friend", labelKey: "friends.relFriend" },
  { value: "spouse", labelKey: "friends.relSpouse" },
  { value: "child", labelKey: "friends.relChild" },
  { value: "parent", labelKey: "friends.relParent" },
  { value: "sibling", labelKey: "friends.relSibling" },
];

export function getRelationshipLabel(
  relationship: RelationshipType,
  t: (key: string) => string,
): string {
  const option = relationshipOptions.find((item) => item.value === relationship);
  return option ? t(option.labelKey) : relationship;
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
