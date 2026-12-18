"use client";

import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import {
  buildRecurringPayload,
  buildRecurringUpdatePayload,
  emptyRecurringForm,
  getDueRecurringTransactions,
  registerRecurringDueTransaction,
  recurringToFormState,
  skipRecurringDueTransaction,
  type RecurringFormState,
} from "@/lib/recurring";
import { translateMaybeRecurringMessage } from "@/lib/recurring/message-keys";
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
    const supabase = createClient();
    const { data, error: loadError } = await supabase
      .from("recurring_transactions")
      .select("*, categories(name, icon, color), wallets(name, icon, color)")
      .order("next_due_date", { ascending: true });

    if (loadError) {
      reportError(loadError.message);
      setRecurrings([]);
    } else {
      setRecurrings((data ?? []) as RecurringTransaction[]);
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

      const query = editingId
        ? supabase
            .from("recurring_transactions")
            .update(buildRecurringUpdatePayload(form))
            .eq("id", editingId)
        : supabase.from("recurring_transactions").insert({
            user_id: user.id,
            ...buildRecurringPayload(form),
          });

      const { data, error: saveError } = await query
        .select("*, categories(name, icon, color), wallets(name, icon, color)")
        .single();

      if (saveError) {
        reportError(saveError.message);
        setSubmitting(false);
        return;
      }

      const saved = data as RecurringTransaction;

      setRecurrings((current) =>
        (editingId
          ? current.map((item) => (item.id === editingId ? saved : item))
          : [...current, saved]
        ).sort((a, b) => a.next_due_date.localeCompare(b.next_due_date)),
      );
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
        reportError(result.error === "already_registered" ? "recurring.errAlreadyRegistered" : result.error);
        setActingId(null);
        return;
      }

      setRecurrings((current) =>
        current
          .map((item) =>
            item.id === recurring.id ? result.updatedRecurring : item,
          )
          .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date)),
      );

      if (result.transaction) {
        onTransactionCreated?.(result.transaction);
      }

      reportMessage(`recurring.msgRegistered|${recurring.title}`);
      setActingId(null);
    },
    [onTransactionCreated, reportError, reportMessage],
  );

  const skipDue = useCallback(async (recurring: RecurringTransaction) => {
    setActingId(recurring.id);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const result = await skipRecurringDueTransaction(supabase, recurring);

    if (!result.ok) {
      reportError(result.error);
      setActingId(null);
      return;
    }

    setRecurrings((current) =>
      current
        .map((item) => (item.id === recurring.id ? result.updatedRecurring : item))
        .sort((a, b) => a.next_due_date.localeCompare(b.next_due_date)),
    );
    reportMessage(`recurring.msgSkipped|${recurring.title}`);
    setActingId(null);
  }, [reportError, reportMessage]);

  const toggleActive = useCallback(async (recurring: RecurringTransaction) => {
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { data, error: updateError } = await supabase
      .from("recurring_transactions")
      .update({ is_active: !recurring.is_active })
      .eq("id", recurring.id)
      .select("*, categories(name, icon, color), wallets(name, icon, color)")
      .single();

    if (updateError) {
      reportError(updateError.message);
      return;
    }

    setRecurrings((current) =>
      current.map((item) => (item.id === recurring.id ? (data as RecurringTransaction) : item)),
    );
  }, [reportError]);

  const deleteRecurring = useCallback(async (id: string) => {
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("recurring_transactions")
      .delete()
      .eq("id", id);

    if (deleteError) {
      reportError(deleteError.message);
      return;
    }

    setRecurrings((current) => current.filter((item) => item.id !== id));
    reportMessage("recurring.msgDeleted");
  }, [reportError, reportMessage]);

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
    toggleActive,
    deleteRecurring,
    reload: loadRecurrings,
  };
}
