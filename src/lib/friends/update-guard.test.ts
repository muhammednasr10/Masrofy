import { describe, expect, it } from "vitest";
import {
  guardFriendshipUpdate,
  type FriendshipUpdateRow,
} from "@/lib/friends/update-guard";

const base: FriendshipUpdateRow = {
  id: "f1",
  requester_id: "alice",
  addressee_id: "bob",
  status: "pending",
  requester_shares_activity: false,
  addressee_shares_activity: false,
  dependent_user_id: null,
};

describe("guardFriendshipUpdate", () => {
  it("lets the addressee accept a pending request", () => {
    expect(
      guardFriendshipUpdate("bob", base, {
        ...base,
        status: "accepted",
        addressee_shares_activity: true,
      }),
    ).toEqual({ ok: true });
  });

  it("blocks the requester from accepting their own request", () => {
    expect(
      guardFriendshipUpdate("alice", base, { ...base, status: "accepted" }),
    ).toEqual({ ok: false, reason: "friendship_status_not_allowed" });
  });

  it("blocks flipping the other party's share flag", () => {
    const accepted = { ...base, status: "accepted" as const };
    expect(
      guardFriendshipUpdate("alice", accepted, {
        ...accepted,
        addressee_shares_activity: true,
      }),
    ).toEqual({ ok: false, reason: "friendship_share_not_owned" });
  });

  it("allows self-marking as dependent and blocks marking the other user", () => {
    const accepted = { ...base, status: "accepted" as const };
    expect(
      guardFriendshipUpdate("bob", accepted, {
        ...accepted,
        dependent_user_id: "bob",
      }),
    ).toEqual({ ok: true });

    expect(
      guardFriendshipUpdate("alice", accepted, {
        ...accepted,
        dependent_user_id: "bob",
      }),
    ).toEqual({ ok: false, reason: "friendship_dependent_not_allowed" });
  });

  it("locks requester/addressee identity", () => {
    expect(
      guardFriendshipUpdate("alice", base, {
        ...base,
        addressee_id: "carol",
      }),
    ).toEqual({ ok: false, reason: "friendship_identity_immutable" });
  });
});
