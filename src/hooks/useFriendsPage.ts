"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { usePageFeedback } from "@/hooks/usePageFeedback";
import {
  inviteFriendByEmail,
  loadFriendActivity,
  loadFriendsPageData,
  loadFriendWallets,
  respondToFriendRequest,
  sendFriendTransfer,
  updateFriendshipLink,
} from "@/lib/friends";
import { resolveFriendsActionFeedback } from "@/lib/friends/action-messages";
import type { FriendActivity, Friendship, RelationshipType, Wallet, WalletTransfer } from "@/lib/types/database";
import type { FriendWallet } from "@/lib/friends/types";

export function useFriendsPage() {
  const t = useTranslations();
  const { error, message, setError, setMessage, clearFeedback } = usePageFeedback();

  const [currentUserId, setCurrentUserId] = useState("");
  const [currency, setCurrency] = useState("EGP");
  const [myWallets, setMyWallets] = useState<Wallet[]>([]);
  const [friendships, setFriendships] = useState<Friendship[]>([]);
  const [transfers, setTransfers] = useState<WalletTransfer[]>([]);
  const [friendWallets, setFriendWallets] = useState<FriendWallet[]>([]);
  const [friendActivity, setFriendActivity] = useState<FriendActivity | null>(null);
  const [myMonthExpenses, setMyMonthExpenses] = useState(0);
  const [myMonthIncome, setMyMonthIncome] = useState(0);

  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [relationshipType, setRelationshipType] = useState<RelationshipType>("friend");
  const [shareMyActivity, setShareMyActivity] = useState(false);
  const [pendingShareBack, setPendingShareBack] = useState<Record<string, boolean>>({});

  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [senderWalletId, setSenderWalletId] = useState("");
  const [receiverWalletId, setReceiverWalletId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const applyActionResult = useCallback(
    (result: Parameters<typeof resolveFriendsActionFeedback>[0], fallbackMessageKey?: string) => {
      const feedback = resolveFriendsActionFeedback(result, t);
      if (feedback.error) {
        setError(feedback.error);
        return false;
      }
      setMessage(feedback.message ?? (fallbackMessageKey ? t(fallbackMessageKey) : ""));
      return true;
    },
    [setError, setMessage, t],
  );

  const loadData = useCallback(async () => {
    const supabase = createClient();
    const data = await loadFriendsPageData(supabase);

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

  const tableFriendships = useMemo(
    () =>
      friendships.filter(
        (friendship) => friendship.status === "accepted" || friendship.status === "pending",
      ),
    [friendships],
  );

  function openInvite() {
    setInviteEmail("");
    setRelationshipType("friend");
    setShareMyActivity(false);
    setInviteOpen(true);
  }

  function closeInvite() {
    setInviteOpen(false);
  }

  async function handleInvite(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    clearFeedback();

    const supabase = createClient();
    const result = await inviteFriendByEmail(supabase, {
      currentUserId,
      email: inviteEmail,
      relationshipType,
      shareMyActivity,
    });

    if (!applyActionResult(result, "friends.inviteSentFallback")) {
      setSubmitting(false);
      return;
    }

    setInviteEmail("");
    setShareMyActivity(false);
    setInviteOpen(false);
    setSubmitting(false);
    await loadData();
  }

  async function handleRespond(
    friendshipId: string,
    status: "accepted" | "declined",
    shareBack = false,
  ) {
    clearFeedback();
    const supabase = createClient();
    const result = await respondToFriendRequest(supabase, friendshipId, status, shareBack);

    if (!applyActionResult(result)) {
      return;
    }

    setPendingShareBack((prev) => {
      const next = { ...prev };
      delete next[friendshipId];
      return next;
    });
    await loadData();
  }

  async function handleRelationshipChange(friendshipId: string, nextType: RelationshipType) {
    clearFeedback();
    const supabase = createClient();
    const result = await updateFriendshipLink(supabase, friendshipId, {
      relationshipType: nextType,
    });

    if (!applyActionResult(result)) {
      return;
    }

    await loadData();
  }

  async function handleShareChange(friendship: Friendship, share: boolean) {
    clearFeedback();
    const supabase = createClient();
    const result = await updateFriendshipLink(supabase, friendship.id, {
      shareMyActivity: share,
      currentUserId,
      requesterId: friendship.requester_id,
      addresseeId: friendship.addressee_id,
    });

    if (result.error || result.errorKey) {
      applyActionResult(result);
      return;
    }

    setMessage(share ? t("friends.shareOpened") : t("friends.shareClosed"));
    await loadData();
  }

  function handlePendingShareBackChange(friendshipId: string, share: boolean) {
    setPendingShareBack((prev) => ({ ...prev, [friendshipId]: share }));
  }

  async function handleSelectFriend(friendId: string) {
    setSelectedFriendId(friendId);
    setFriendActivity(null);
    setFriendWallets([]);
    setReceiverWalletId("");
    clearFeedback();

    const supabase = createClient();
    const result = await loadFriendWallets(supabase, friendId);

    if (result.error || result.errorKey) {
      applyActionResult(result);
      return;
    }

    setFriendWallets(result.wallets ?? []);
    setReceiverWalletId(result.defaultReceiverWalletId ?? "");
  }

  async function handleViewActivity(friendId: string) {
    clearFeedback();
    setFriendActivity(null);

    const supabase = createClient();
    const result = await loadFriendActivity(supabase, friendId);

    if (result.error || result.errorKey) {
      applyActionResult(result);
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

  async function handleTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    clearFeedback();

    const supabase = createClient();
    const result = await sendFriendTransfer(supabase, {
      senderWalletId,
      receiverWalletId,
      amount: Number(transferAmount),
      note: transferNote.trim() || null,
    });

    if (!applyActionResult(result, "friends.transferSentFallback")) {
      setSubmitting(false);
      return;
    }

    setTransferAmount("");
    setTransferNote("");
    setSubmitting(false);
    await loadData();
  }

  return {
    loading,
    submitting,
    error,
    message,
    currency,
    myWallets,
    tableFriendships,
    friendWallets,
    friendActivity,
    myMonthExpenses,
    myMonthIncome,
    selectedFriendId,
    senderWalletId,
    receiverWalletId,
    transferAmount,
    transferNote,
    inviteOpen,
    inviteEmail,
    relationshipType,
    shareMyActivity,
    pendingShareBack,
    transfers,
    currentUserId,
    openInvite,
    closeInvite,
    setInviteEmail,
    setRelationshipType,
    setShareMyActivity,
    setSenderWalletId,
    setReceiverWalletId,
    setTransferAmount,
    setTransferNote,
    handleInvite,
    handleRespond,
    handleRelationshipChange,
    handleShareChange,
    handlePendingShareBackChange,
    handleSelectFriend,
    handleViewActivity,
    handleTransfer,
  };
}
