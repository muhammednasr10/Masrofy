"use client";

import type { Dispatch, SetStateAction } from "react";
import { createClient } from "@/lib/supabase/client";
import { adminUpdateSupportContact } from "@/lib/support/contact-api";
import type { SupportContact } from "@/lib/support/contact";

export function useAdminSupportContact(
  contact: SupportContact,
  setContact: Dispatch<SetStateAction<SupportContact>>,
  setActingId: (id: string | null) => void,
  setError: (error: string | null) => void,
  setMessage: (message: string | null) => void,
) {
  async function saveSupportContact(next: SupportContact) {
    setActingId("support");
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { contact: saved, error: updateError } = await adminUpdateSupportContact(
      supabase,
      next,
    );

    if (updateError || !saved) {
      setError(updateError ?? "failed");
      setActingId(null);
      return false;
    }

    setContact(saved);
    setMessage("support-saved");
    setActingId(null);
    return true;
  }

  return { saveSupportContact, contact };
}
