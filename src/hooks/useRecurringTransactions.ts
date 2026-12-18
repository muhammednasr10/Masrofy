"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import {
  emptyRecurringForm,
  getDueRecurringTransactions,
  registerRecurringDueTransaction,
  recurringToFormState,
  skipRecurringDueTransaction,
  type RecurringFormState,
} from "@/lib/recurring";
import { translateMaybeRecurringMessage } from "@/lib/recurring/message-keys";
import {
  deleteRecurringTransaction,
  loadRecurringTransactions,
  saveRecurringTransaction,
  sortRecurringsByDue,
  toggleRecurringActive,
  upsertSortedRecurring,
} from "@/lib/recurring/mutations";
import type { Category, RecurringTransaction, Transaction, Wallet } from "@/lib/types/database";

export function useRecurringTransactions({
  categories,
  defaultWalletId,
  onTransactionCreated,
}: {
  wallets: Wallet[];
  categories: Category[];
  defaultWalletId: string;
  onTransactionCreated?: (transaction: Transaction) => void;
}) {
  const [recurrings, setRecurrings] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RecurringFormState>(() =>
    emptyRecurringForm(defaultWalletId, categories[0]?.id ?? ""),
  );
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const t = useTranslations();
  const reportError = useCallback(
    (message: string | null) => {
      setError(message ? translateMaybeRecurringMessage(message, t) : null);
    },
    [t],
  );
  const reportMessage = useCallback(
    (message: string | null) => {
      setMessage(message ? translateMaybeRecurringMessage(message, t) : null);
    },
    [t],
  );

  const loadRecurrings = useCallback(async () => {
    const { recurrings: rows, error: loadError } = await loadRecurringTransactions(createClient());

    if (loadError) {
      reportError(loadError.message);
      setRecurrings([]);
    } else {
      setRecurrings(rows);
    }

    setLoading(false);
  }, [reportError]);

  useEffect(() => {
    loadRecurrings();
  }, [loadRecurrings]);

  useEffect(() => {
    if (!showFormModal) {
      setEditingId(null);
      setForm(emptyRecurringForm(defaultWalletId, categories[0]?.id ?? ""));
    }
  }, [showFormModal, defaultWalletId, categories]);

  const dueRecurrings = useMemo(() => getDueRecurringTransactions(recurrings), [recurrings]);
  const activeRecurrings = useMemo(
    () => recurrings.filter((item) => item.is_active),
    [recurrings],
  );

  const openFormModal = useCallback(() => {
    setError(null);
    setMessage(null);
    setEditingId(null);
    setForm(emptyRecurringForm(defaultWalletId, categories[0]?.id ?? ""));
    setShowFormModal(true);
  }, [defaultWalletId, categories]);

  const openEditModal = useCallback((recurring: RecurringTransaction) => {
    setError(null);
    setMessage(null);
    setEditingId(recurring.id);
    setForm(recurringToFormState(recurring));
    setShowFormModal(true);
  }, []);

  const closeFormModal = useCallback(() => {
    setShowFormModal(false);
  }, []);

  const handleSave = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      event.preventDefault();
      setSubmitting(true);
      setError(null);
      setMessage(null);

      if (!form.walletId) {
        reportError("recurring.errWalletRequired");
        setSubmitting(false);
        return;
      }

      if (form.type === "expense" && !form.categoryId) {
        reportError("recurring.errCategoryRequired");
        setSubmitting(false);
        return;
      }

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        reportError("recurring.errLoginRequired");
        setSubmitting(false);
        return;
      }

      const { recurring: saved, error: saveError } = await saveRecurringTransaction(
        supabase,
        user.id,
        form,
        editingId,
      );

      if (saveError || !saved) {
        reportError(saveError?.message ?? null);
        setSubmitting(false);
        return;
      }

      setRecurrings((current) => upsertSortedRecurring(current, saved, editingId));
      reportMessage(editingId ? "recurring.msgUpdated" : "recurring.msgAdded");
      closeFormModal();
      setSubmitting(false);
    },
    [form, editingId, closeFormModal, reportError, reportMessage],
  );

  const registerDue = useCallback(
    async (recurring: RecurringTransaction) => {
      setActingId(recurring.id);
      setError(null);
      setMessage(null);

      const supabase = createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        reportError("recurring.errLoginRequired");
        setActingId(null);
        return;
      }

      const result = await registerRecurringDueTransaction(supabase, user.id, recurring);

      if (!result.ok) {
        reportError(
          result.error === "already_registered" ? "recurring.errAlreadyRegistered" : result.error,
        );
        setActingId(null);
        return;
      }

      setRecurrings((current) =>
        sortRecurringsByDue(
          current.map((item) => (item.id === recurring.id ? result.updatedRecurring : item)),
        ),
      );

      if (result.transaction) {
        onTransactionCreated?.(result.transaction);
      }

      reportMessage(`recurring.msgRegistered|${recurring.title}`);
      setActingId(null);
    },
    [onTransactionCreated, reportError, reportMessage],
  );

  const skipDue = useCallback(
    async (recurring: RecurringTransaction) => {
      setActingId(recurring.id);
      setError(null);
      setMessage(null);

      const result = await skipRecurringDueTransaction(createClient(), recurring);

      if (!result.ok) {
        reportError(result.error);
        setActingId(null);
        return;
      }

      setRecurrings((current) =>
        sortRecurringsByDue(
          current.map((item) => (item.id === recurring.id ? result.updatedRecurring : item)),
        ),
      );
      reportMessage(`recurring.msgSkipped|${recurring.title}`);
      setActingId(null);
    },
    [reportError, reportMessage],
  );

  const handleToggleActive = useCallback(
    async (recurring: RecurringTransaction) => {
      setError(null);
      setMessage(null);

      const { recurring: updated, error: updateError } = await toggleRecurringActive(
        createClient(),
        recurring,
      );

      if (updateError || !updated) {
        reportError(updateError?.message ?? null);
        return;
      }

      setRecurrings((current) =>
        current.map((item) => (item.id === recurring.id ? updated : item)),
      );
    },
    [reportError],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setError(null);
      setMessage(null);

      const { error: deleteError } = await deleteRecurringTransaction(createClient(), id);

      if (deleteError) {
        reportError(deleteError.message);
        return;
      }

      setRecurrings((current) => current.filter((item) => item.id !== id));
      reportMessage("recurring.msgDeleted");
    },
    [reportError, reportMessage],
  );

  return {
    recurrings,
    dueRecurrings,
    activeRecurrings,
    loading,
    submitting,
    actingId,
    editingId,
    showFormModal,
    form,
    error,
    message,
    setForm,
    openFormModal,
    openEditModal,
    closeFormModal,
    handleSave,
    registerDue,
    skipDue,
    toggleActive: handleToggleActive,
    deleteRecurring: handleDelete,
    reload: loadRecurrings,
  };
}
