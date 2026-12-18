"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import { getDueRecurringTransactions, type RecurringFormState } from "@/lib/recurring";
import {
  deleteRecurringAction,
  registerDueWithAuth,
  saveRecurringWithAuth,
  skipDueAction,
  toggleActiveAction,
} from "@/lib/recurring/auth-actions";
import {
  initialRecurringFormState,
  recurringFormModalAddState,
  recurringFormModalClosedState,
  recurringFormModalEditState,
} from "@/lib/recurring/form-modal-state";
import { translateMaybeRecurringMessage } from "@/lib/recurring/message-keys";
import {
  applyDueResultToList,
  dropRecurringFromList,
  replaceRecurringInList,
  upsertRecurringInList,
} from "@/lib/recurring/mutation-side-effects";
import { loadRecurringTransactions } from "@/lib/recurring/mutations";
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
  const defaultCategoryId = categories[0]?.id ?? "";
  const [recurrings, setRecurrings] = useState<RecurringTransaction[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [actingId, setActingId] = useState<string | null>(null);
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<RecurringFormState>(() =>
    initialRecurringFormState(defaultWalletId, defaultCategoryId),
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
      const reset = recurringFormModalClosedState(defaultWalletId, defaultCategoryId);
      setEditingId(reset.editingId);
      setForm(reset.form);
    }
  }, [showFormModal, defaultWalletId, defaultCategoryId]);

  const dueRecurrings = useMemo(() => getDueRecurringTransactions(recurrings), [recurrings]);
  const activeRecurrings = useMemo(
    () => recurrings.filter((item) => item.is_active),
    [recurrings],
  );

  const openFormModal = useCallback(() => {
    setError(null);
    setMessage(null);
    const next = recurringFormModalAddState(defaultWalletId, defaultCategoryId);
    setEditingId(next.editingId);
    setForm(next.form);
    setShowFormModal(true);
  }, [defaultWalletId, defaultCategoryId]);

  const openEditModal = useCallback((recurring: RecurringTransaction) => {
    setError(null);
    setMessage(null);
    const next = recurringFormModalEditState(recurring);
    setEditingId(next.editingId);
    setForm(next.form);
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

      const { recurring: saved, error: saveError } = await saveRecurringWithAuth(
        createClient(),
        form,
        editingId,
      );

      if (saveError || !saved) {
        reportError(saveError);
        setSubmitting(false);
        return;
      }

      setRecurrings((current) => upsertRecurringInList(current, saved, editingId));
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

      const result = await registerDueWithAuth(createClient(), recurring);

      if (!result.ok) {
        reportError(result.error);
        setActingId(null);
        return;
      }

      setRecurrings((current) =>
        applyDueResultToList(current, recurring.id, result.updatedRecurring),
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

      const result = await skipDueAction(createClient(), recurring);

      if (!result.ok) {
        reportError(result.error);
        setActingId(null);
        return;
      }

      setRecurrings((current) =>
        applyDueResultToList(current, recurring.id, result.updatedRecurring),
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

      const { recurring: updated, error: updateError } = await toggleActiveAction(
        createClient(),
        recurring,
      );

      if (updateError || !updated) {
        reportError(updateError?.message ?? null);
        return;
      }

      setRecurrings((current) => replaceRecurringInList(current, recurring.id, updated));
    },
    [reportError],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      setError(null);
      setMessage(null);

      const { error: deleteError } = await deleteRecurringAction(createClient(), id);

      if (deleteError) {
        reportError(deleteError.message);
        return;
      }

      setRecurrings((current) => dropRecurringFromList(current, id));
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