"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { usePageFeedback } from "@/hooks/usePageFeedback";
import { useFriendsInvite } from "@/hooks/useFriendsInvite";
import { useFriendsTransfer } from "@/hooks/useFriendsTransfer";
import {
  loadFriendActivity,
  loadFriendsPageData,
  respondToFriendRequest,
  updateFriendshipLink,
} from "@/lib/friends";
import { resolveFriendsActionFeedback } from "@/lib/friends/action-messages";
import type { FriendActivity, Friendship, RelationshipType, Wallet, WalletTransfer } from "@/lib/types/database";

export function useFriendsPage() {
  const t = useTranslations();
  const { error, message, setError, setMessage, clearFeedback } = usePageFeedback();

  const [currentUserId, setCurrentUserId] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [myWallets, setMyWallets] = useState<Wallet[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [transfers, setTransfers] = useState<WalletTransfer[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivity | null>(null);
  const [myMonthExpenses, setMyMonthExpenses] = useState(0);
  const [myMonthIncome, setMyMonthIncome] = useState(0);
  const [pendingShareBack, setPendingShareBack] = useState<Record<string, boolean>>({});
  const [senderWalletId, setSenderWalletId] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    const data = await loadFriendsPageData(createClient());

    if (!data) {
      setLoading(false);
      return;
    }

    setCurrentUserId(data.currentUserId);
    setCurrency(data.currency);
    setMyWallets(data.myWallets);
    setFriendships(data.friendships);
    setTransfers(data.transfers);
    setSenderWalletId(data.defaultSenderWalletId);
    setLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const invite = useFriendsInvite({
    currentUserId,
    t,
    clearFeedback,
    setError,
    setMessage,
    setSubmitting,
    loadData,
  });

  const transfer = useFriendsTransfer({
    senderWalletId,
    setSenderWalletId,
    t,
    clearFeedback,
    setError,
    setMessage,
    setSubmitting,
    loadData,
  });

  const tableFriendships = useMemo(
    () =>
      friendships.filter(
        (friendship) => friendship.status === "accepted" || friendship.status === "pending",
      ),
    [friendships],
  );

  async function handleRespond(
    friendshipId: string,
    status: "accepted" | "declined",
    shareBack = false,
  ) {
    clearFeedback();
    const result = await respondToFriendRequest(createClient(), friendshipId, status, shareBack);
    const feedback = resolveFriendsActionFeedback(result, t);

    if (feedback.error) {
      setError(feedback.error);
      return;
    }

    setMessage(feedback.message ?? "");
    setPendingShareBack((prev) => {
      const next = { ...prev };
      delete next[friendshipId];
      return next;
    });
    await loadData();
  }

  async function handleRelationshipChange(friendshipId: string, nextType: RelationshipType) {
    clearFeedback();
    const result = await updateFriendshipLink(createClient(), friendshipId, {
      relationshipType: nextType,
    });
    const feedback = resolveFriendsActionFeedback(result, t);

    if (feedback.error) {
      setError(feedback.error);
      return;
    }

    setMessage(feedback.message ?? "");
    await loadData();
  }

  async function handleShareChange(friendship: Friendship, share: boolean) {
    clearFeedback();
    const result = await updateFriendshipLink(createClient(), friendship.id, {
      shareMyActivity: share,
      currentUserId,
      requesterId: friendship.requester_id,
      addresseeId: friendship.addressee_id,
    });

    if (result.error || result.errorKey) {
      const feedback = resolveFriendsActionFeedback(result, t);
      setError(feedback.error);
      return;
    }

    setMessage(share ? t("friends.shareOpened") : t("friends.shareClosed"));
    await loadData();
  }

  function handlePendingShareBackChange(friendshipId: string, share: boolean) {
    setPendingShareBack((prev) => ({ ...prev, [friendshipId]: share }));
  }

  async function handleViewActivity(friendId: string) {
    clearFeedback();
    setFriendActivity(null);

    const supabase = createClient();
    const result = await loadFriendActivity(supabase, friendId);
    const feedback = resolveFriendsActionFeedback(result, t);

    if (feedback.error) {
      setError(feedback.error);
      return;
    }

    setFriendActivity(result.activity ?? null);

    const monthStart = new Date();
    monthStart.setDate(1);
    const startKey = monthStart.toISOString().slice(0, 10);
    const { data: myRows } = await supabase
      .from("transactions")
      .select("type, amount")
      .gte("transaction_date", startKey)
      .in("type", ["expense", "income"]);

    let expenses = 0;
    let income = 0;
    for (const row of myRows ?? []) {
      const amount = Number(row.amount) || 0;
      if (row.type === "expense") {
        expenses += amount;
      } else {
        income += amount;
      }
    }
    setMyMonthExpenses(expenses);
    setMyMonthIncome(income);
  }

  return {
    loading,
    submitting,
    error,
    message,
    currency,
    myWallets,
    tableFriendships,
    friendWallets: transfer.friendWallets,
    friendActivity,
    myMonthExpenses,
    myMonthIncome,
    selectedFriendId: transfer.selectedFriendId,
    senderWalletId: transfer.senderWalletId,
    receiverWalletId: transfer.receiverWalletId,
    transferAmount: transfer.transferAmount,
    transferNote: transfer.transferNote,
    inviteOpen: invite.inviteOpen,
    inviteEmail: invite.inviteEmail,
    relationshipType: invite.relationshipType,
    shareMyActivity: invite.shareMyActivity,
    pendingShareBack,
    transfers,
    currentUserId,
    openInvite: invite.openInvite,
    closeInvite: invite.closeInvite,
    setInviteEmail: invite.setInviteEmail,
    setRelationshipType: invite.setRelationshipType,
    setShareMyActivity: invite.setShareMyActivity,
    setSenderWalletId: transfer.setSenderWalletId,
    setReceiverWalletId: transfer.setReceiverWalletId,
    setTransferAmount: transfer.setTransferAmount,
    setTransferNote: transfer.setTransferNote,
    handleInvite: invite.handleInvite,
    handleRespond,
    handleRelationshipChange,
    handleShareChange,
    handlePendingShareBackChange,
    handleSelectFriend: transfer.handleSelectFriend,
    handleViewActivity,
    handleTransfer: transfer.handleTransfer,
  };
}
