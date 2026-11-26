"use client";

import { useMemo, useState, type Dispatch, type SetStateAction } from "react";
import { createClient } from "@/lib/supabase/client";
import {
  adminDeleteSubscriber,
  adminUpdateSubscriber,
  filterProfilesByQuery,
  type AdminSubscriberUpdate,
} from "@/lib/admin/subscriptions";
import type { Profile } from "@/lib/types/database";

export function useAdminSubscribers(
  profiles: Profile[],
  setProfiles: Dispatch<SetStateAction<Profile[]>>,
  setActingId: (id: string | null) => void,
  setError: (error: string | null) => void,
  setMessage: (message: string | null) => void,
) {
  const [subscriberQuery, setSubscriberQuery] = useState("");

  const filteredProfiles = useMemo(
    () => filterProfilesByQuery(profiles, subscriberQuery),
    [profiles, subscriberQuery],
  );

  async function saveSubscriber(input: AdminSubscriberUpdate) {
    setActingId(input.userId);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { profile, error: updateError } = await adminUpdateSubscriber(supabase, input);

    if (updateError || !profile) {
      setError(updateError ?? "failed");
      setActingId(null);
      return false;
    }

    setProfiles((current) =>
      current.map((row) => (row.id === profile.id ? { ...row, ...profile } : row)),
    );
    setMessage("saved");
    setActingId(null);
    return true;
  }

  async function deleteSubscriber(userId: string) {
    setActingId(userId);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const {
      data: { session },
    } = await supabase.auth.getSession();

    if (!session?.access_token) {
      setError("not_authenticated");
      setActingId(null);
      return;
    }

    const { error: deleteError } = await adminDeleteSubscriber(session.access_token, userId);

    if (deleteError) {
      setError(deleteError);
      setActingId(null);
      return;
    }

    setProfiles((current) => current.filter((row) => row.id !== userId));
    setMessage("deleted");
    setActingId(null);
  }

  return {
    profiles: filteredProfiles,
    subscriberQuery,
    setSubscriberQuery,
    saveSubscriber,
    deleteSubscriber,
  };
}
