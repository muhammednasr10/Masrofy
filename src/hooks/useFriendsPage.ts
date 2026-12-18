"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { relationshipOptions } from "@/lib/constants/friendship-options";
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
import type { FriendActivity, Friendship, RelationshipType, Wallet, WalletTransfer } from "@/lib/types/database";
import type { FriendWallet } from "@/lib/friends/types";

export function useFriendsPage() {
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
  const [relationshipType, setRelationshipType] =
    useState<(typeof relationshipOptions)[number]["value"]>("friend");
  const [shareMyActivity, setShareMyActivity] = useState(false);
  const [pendingShareBack, setPendingShareBack] = useState<Record<string, boolean>>({});

  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [senderWalletId, setSenderWalletId] = useState("");
  const [receiverWalletId, setReceiverWalletId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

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
        (friendship) =>
          friendship.status === "accepted" ||
          friendship.status === "pending",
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

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    setInviteEmail("");
    setShareMyActivity(false);
    setInviteOpen(false);
    setMessage(result.message ?? "تم إرسال طلب الاتصال.");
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

    if (result.error) {
      setError(result.error);
      return;
    }

    setPendingShareBack((prev) => {
      const next = { ...prev };
      delete next[friendshipId];
      return next;
    });
    setMessage(result.message ?? "");
    await loadData();
  }

  async function handleRelationshipChange(friendshipId: string, nextType: RelationshipType) {
    clearFeedback();
    const supabase = createClient();
    const result = await updateFriendshipLink(supabase, friendshipId, {
      relationshipType: nextType,
    });

    if (result.error) {
      setError(result.error);
      return;
    }

    setMessage(result.message ?? "");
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

    if (result.error) {
      setError(result.error);
      return;
    }

    setMessage(share ? "اتفتحت مشاركة ملخصك." : "اتوقفت مشاركة ملخصك.");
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

    if (result.error) {
      setError(result.error);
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

    if (result.error) {
      setError(result.error);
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
      } else if (row.type === "income") {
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

    if (result.error) {
      setError(result.error);
      setSubmitting(false);
      return;
    }

    setTransferAmount("");
    setTransferNote("");
    setMessage(result.message ?? "تم إرسال التحويل.");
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
