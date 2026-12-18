"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { loadFriendWallets, sendFriendTransfer } from "@/lib/friends";
import { resolveFriendsActionFeedback } from "@/lib/friends/action-messages";
import type { FriendWallet } from "@/lib/friends/types";

type Translate = (key: string, params?: Record<string, string>) => string;

type UseFriendsTransferOptions = {
  senderWalletId: string;
  setSenderWalletId: (id: string) => void;
  t: Translate;
  clearFeedback: () => void;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  setSubmitting: (value: boolean) => void;
  loadData: () => Promise<void>;
};

export function useFriendsTransfer({
  senderWalletId,
  setSenderWalletId,
  t,
  clearFeedback,
  setError,
  setMessage,
  setSubmitting,
  loadData,
}: UseFriendsTransferOptions) {
  const [selectedFriendId, setSelectedFriendId] = useState("");
  const [receiverWalletId, setReceiverWalletId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [friendWallets, setFriendWallets] = useState<FriendWallet[]>([]);

  async function handleSelectFriend(friendId: string) {
    setSelectedFriendId(friendId);
    setFriendWallets([]);
    setReceiverWalletId("");
    clearFeedback();

    const result = await loadFriendWallets(createClient(), friendId);
    const feedback = resolveFriendsActionFeedback(result, t);

    if (feedback.error) {
      setError(feedback.error);
      return;
    }

    setFriendWallets(result.wallets ?? []);
    setReceiverWalletId(result.defaultReceiverWalletId ?? "");
  }

  async function handleTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitting(true);
    clearFeedback();

    const result = await sendFriendTransfer(createClient(), {
      senderWalletId,
      receiverWalletId,
      amount: Number(transferAmount),
      note: transferNote.trim() || null,
    });
    const feedback = resolveFriendsActionFeedback(result, t);

    if (feedback.error) {
      setError(feedback.error);
      setSubmitting(false);
      return;
    }

    setMessage(feedback.message ?? t("friends.transferSentFallback"));
    setTransferAmount("");
    setTransferNote("");
    setSubmitting(false);
    await loadData();
  }

  return {
    selectedFriendId,
    senderWalletId,
    receiverWalletId,
    transferAmount,
    transferNote,
    friendWallets,
    setSenderWalletId,
    setReceiverWalletId,
    setTransferAmount,
    setTransferNote,
    handleSelectFriend,
    handleTransfer,
  };
}
