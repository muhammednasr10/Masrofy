import { describe, expect, it } from "vitest";
import { getDependentLink, getRelationshipLabel } from "@/lib/constants/friendship-options";

describe("relationship labels", () => {
  it("keeps child/parent labels without flipping to guardian roles", () => {
    expect(getRelationshipLabel("child")).toBe("ابن / ابنة");
    expect(getRelationshipLabel("parent")).toBe("أب / أم");
    expect(getRelationshipLabel("friend")).toBe("صديق");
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
