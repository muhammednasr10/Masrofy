import type { SupabaseClient } from "@supabase/supabase-js";
import type { FriendActivity, Profile } from "@/lib/types/database";
import type { FriendWallet } from "@/lib/friends/types";

export type FriendsActionResult = {
  error?: string;
  errorKey?: string;
  message?: string;
  messageKey?: string;
  messageParams?: Record<string, string>;
  wallets?: FriendWallet[];
  defaultReceiverWalletId?: string;
  activity?: FriendActivity | null;
};

export async function inviteFriendByEmail(
  supabase: SupabaseClient,
  params: {
    currentUserId: string;
    email: string;
    relationshipType: string;
    shareMyActivity: boolean;
  },
): Promise<FriendsActionResult> {
  const { data: foundUsers, error: lookupError } = await supabase.rpc("find_user_by_email", {
    search_email: params.email.trim(),
  });

  if (lookupError) {
    const message = lookupError.message ?? "";
    if (message.includes("rate_limited")) {
      return { errorKey: "friends.inviteRateLimited" };
    }

    return { errorKey: "friends.inviteLookupFailed" };
  }

  const foundUser = (foundUsers as Pick<Profile, "id" | "full_name" | "email">[] | null)?.[0];

  if (!foundUser) {
    return { errorKey: "friends.inviteNotFound" };
  }

  const { error: insertError } = await supabase.from("friendships").insert({
    requester_id: params.currentUserId,
    addressee_id: foundUser.id,
    relationship_type: params.relationshipType,
    requester_shares_activity: params.shareMyActivity,
    dependent_user_id: null,
  });

  if (insertError) {
    return { error: insertError.message };
  }

  return {
    messageKey: "friends.inviteSentTo",
    messageParams: { name: foundUser.full_name ?? foundUser.email ?? "" },
  };
}

export async function respondToFriendRequest(
  supabase: SupabaseClient,
  friendshipId: string,
  status: "accepted" | "declined",
  shareBack = false,
): Promise<FriendsActionResult> {
  const updates =
    status === "accepted"
      ? {
          status,
          addressee_shares_activity: shareBack,
          updated_at: new Date().toISOString(),
        }
      : { status, updated_at: new Date().toISOString() };

  const { error: updateError } = await supabase
    .from("friendships")
    .update(updates)
    .eq("id", friendshipId);

  if (updateError) {
    return { error: updateError.message };
  }

  return {
    messageKey: status === "accepted" ? "friends.inviteAccepted" : "friends.inviteDeclined",
  };
}

export async function loadFriendWallets(
  supabase: SupabaseClient,
  friendId: string,
): Promise<FriendsActionResult> {
  const { data, error: walletsError } = await supabase.rpc("get_friend_wallets", {
    p_friend_id: friendId,
  });

  if (walletsError) {
    return { error: walletsError.message };
  }

  const wallets = (data ?? []) as FriendWallet[];
  const defaultWallet = wallets.find((wallet) => wallet.is_default) ?? wallets[0];

  return {
    wallets,
    defaultReceiverWalletId: defaultWallet?.id ?? "",
  };
}

export async function loadFriendActivity(
  supabase: SupabaseClient,
  friendId: string,
): Promise<FriendsActionResult> {
  const { data, error: activityError } = await supabase.rpc("get_friend_activity", {
    p_friend_id: friendId,
  });

  if (activityError) {
    return { error: activityError.message };
  }

  return {
    activity: ((data as FriendActivity[] | null) ?? [])[0] ?? null,
  };
}

export async function sendFriendTransfer(
  supabase: SupabaseClient,
  params: {
    senderWalletId: string;
    receiverWalletId: string;
    amount: number;
    note: string | null;
  },
): Promise<FriendsActionResult> {
  const { error: transferError } = await supabase.rpc("send_wallet_transfer", {
    p_sender_wallet_id: params.senderWalletId,
    p_receiver_wallet_id: params.receiverWalletId,
    p_amount: params.amount,
    p_note: params.note,
  });

  if (transferError) {
    return { error: transferError.message };
  }

  return { messageKey: "friends.transferSent" };
}

export async function updateFriendshipLink(
  supabase: SupabaseClient,
  friendshipId: string,
  patch: {
    relationshipType?: string;
    shareMyActivity?: boolean;
    currentUserId?: string;
    requesterId?: string;
    addresseeId?: string;
  },
): Promise<FriendsActionResult> {
  const updates: {
    relationship_type?: string;
    requester_shares_activity?: boolean;
    addressee_shares_activity?: boolean;
    updated_at: string;
  } = { updated_at: new Date().toISOString() };

  if (patch.relationshipType) {
    updates.relationship_type = patch.relationshipType;
  }

  if (
    patch.shareMyActivity !== undefined &&
    patch.currentUserId &&
    patch.requesterId &&
    patch.addresseeId
  ) {
    if (patch.currentUserId === patch.requesterId) {
      updates.requester_shares_activity = patch.shareMyActivity;
    } else if (patch.currentUserId === patch.addresseeId) {
      updates.addressee_shares_activity = patch.shareMyActivity;
    }
  }

  const { error } = await supabase.from("friendships").update(updates).eq("id", friendshipId);

  if (error) {
    return { error: error.message };
  }

  return { messageKey: "friends.relationshipUpdated" };
}
