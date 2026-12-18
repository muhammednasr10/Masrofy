"use client";

import { FormEvent, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { inviteFriendByEmail } from "@/lib/friends";
import { resolveFriendsActionFeedback } from "@/lib/friends/action-messages";
import type { RelationshipType } from "@/lib/types/database";

type Translate = (key: string, params?: Record<string, string>) => string;

type UseFriendsInviteOptions = {
  currentUserId: string;
  t: Translate;
  clearFeedback: () => void;
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  setSubmitting: (value: boolean) => void;
  loadData: () => Promise<void>;
};

export function useFriendsInvite({
  currentUserId,
  t,
  clearFeedback,
  setError,
  setMessage,
  setSubmitting,
  loadData,
}: UseFriendsInviteOptions) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [relationshipType, setRelationshipType] = useState<RelationshipType>("friend");
  const [shareMyActivity, setShareMyActivity] = useState(false);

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

    const result = await inviteFriendByEmail(createClient(), {
      currentUserId,
      email: inviteEmail,
      relationshipType,
      shareMyActivity,
    });
    const feedback = resolveFriendsActionFeedback(result, t);

    if (feedback.error) {
      setError(feedback.error);
      setSubmitting(false);
      return;
    }

    setMessage(feedback.message ?? t("friends.inviteSentFallback"));
    setInviteEmail("");
    setShareMyActivity(false);
    setInviteOpen(false);
    setSubmitting(false);
    await loadData();
  }

  return {
    inviteOpen,
    inviteEmail,
    relationshipType,
    shareMyActivity,
    openInvite,
    closeInvite,
    setInviteEmail,
    setRelationshipType,
    setShareMyActivity,
    handleInvite,
  };
}
