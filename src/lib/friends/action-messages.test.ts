import { describe, expect, it } from "vitest";
import { resolveFriendsActionFeedback } from "@/lib/friends/action-messages";

describe("resolveFriendsActionFeedback", () => {
  const t = (key: string, params?: Record<string, string>) =>
    params?.name ? `${key}:${params.name}` : key;

  it("prefers errorKey over raw error", () => {
    expect(
      resolveFriendsActionFeedback({ errorKey: "friends.inviteNotFound", error: "raw" }, t),
    ).toEqual({ error: "friends.inviteNotFound", message: null });
  });

  it("resolves messageKey with params", () => {
    expect(
      resolveFriendsActionFeedback(
        { messageKey: "friends.inviteSentTo", messageParams: { name: "Sara" } },
        t,
      ),
    ).toEqual({ error: null, message: "friends.inviteSentTo:Sara" });
  });

  it("falls back to raw message", () => {
    expect(resolveFriendsActionFeedback({ message: "ok" }, t)).toEqual({
      error: null,
      message: "ok",
    });
  });
});
