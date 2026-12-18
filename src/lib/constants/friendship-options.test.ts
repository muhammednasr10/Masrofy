import { describe, expect, it } from "vitest";
import { getDependentLink, getRelationshipLabel } from "@/lib/constants/friendship-options";

const labels: Record<string, string> = {
  "friends.relFriend": "صديق",
  "friends.relSpouse": "زوج / زوجة",
  "friends.relChild": "ابن / ابنة",
  "friends.relParent": "أب / أم",
  "friends.relSibling": "أخ / أخت",
};

function t(key: string) {
  return labels[key] ?? key;
}

describe("relationship labels", () => {
  it("keeps child/parent labels without flipping to guardian roles", () => {
    expect(getRelationshipLabel("child", t)).toBe("ابن / ابنة");
    expect(getRelationshipLabel("parent", t)).toBe("أب / أم");
    expect(getRelationshipLabel("friend", t)).toBe("صديق");
  });
});

describe("dependent link", () => {
  it("treats the other person as dependent when their id is stored", () => {
    const link = getDependentLink(
      {
        requester_id: "me",
        addressee_id: "wife",
        dependent_user_id: "wife",
      },
      "me",
    );

    expect(link).toEqual({
      otherUserId: "wife",
      otherIsDependent: true,
      iAmDependent: false,
    });
  });
});
