"use client";

import { createClient } from "@/lib/supabase/client";
import {
  reviewCategorySuggestion,
  reviewCategorySuggestions,
  updatePendingSuggestion,
} from "@/lib/admin/suggestions";
import type { SuggestionReviewEdits } from "@/lib/admin/suggestion-form";

export function useAdminSuggestions(
  reload: () => Promise<void>,
  setActingId: (id: string | null) => void,
  setError: (error: string | null) => void,
  setMessage: (message: string | null) => void,
) {
  async function reviewMany(ids: string[], approve: boolean) {
    if (ids.length === 0) {
      return;
    }

    setActingId("bulk");
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error } = await reviewCategorySuggestions(supabase, ids, approve);

    if (error) {
      setError(error);
      setActingId(null);
      return;
    }

    await reload();
    setActingId(null);
  }

  async function review(id: string, approve: boolean, edits?: SuggestionReviewEdits) {
    setActingId(id);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error } = await reviewCategorySuggestion(supabase, id, approve, edits);

    if (error) {
      setError(error);
      setActingId(null);
      return;
    }

    await reload();
    setActingId(null);
  }

  async function saveEdits(id: string, edits: SuggestionReviewEdits) {
    setActingId(id);
    setError(null);
    setMessage(null);
    const supabase = createClient();
    const { error } = await updatePendingSuggestion(supabase, id, edits);

    if (error) {
      setError(error);
      setActingId(null);
      return;
    }

    await reload();
    setActingId(null);
  }

  return { review, reviewMany, saveEdits };
}
