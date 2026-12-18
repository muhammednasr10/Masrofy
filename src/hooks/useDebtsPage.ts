"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { summarizeDebts } from "@/lib/debts/balance";
import { deleteDebt, isDebtMessageKey, recordDebtPayment, saveDebt } from "@/lib/debts/commands";
import { translateMaybeDebtMessage } from "@/lib/debts/message-keys";
import {
  buildDebtRows,
  debtToForm,
  emptyDebtForm,
  todayKey,
  type DebtFormState,
  type DebtRow,
} from "@/lib/debts/form";
import { loadDebtsPageData } from "@/lib/debts/load-page-data";
import { createClient } from "@/lib/supabase/client";
import type { Category, Debt, DebtPayment, Wallet } from "@/lib/types/database";

export type { DebtFormState, DebtRow };

export function useDebtsPage() {
  const t = useTranslations();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  function translateCaught(caught: unknown, fallbackKey: string) {
    if (caught instanceof Error && isDebtMessageKey(caught.message)) {
      return translateMaybeDebtMessage(caught.message, t);
    }
    if (caught instanceof Error) {
      return caught.message;
    }
    return t(fallbackKey);
  }

  const [currency, setCurrency] = useState("EGP");
  const [debts, setDebts] = useState<Debt[]>([]);
  const [payments, setPayments] = useState<DebtPayment[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [wallets, setWallets] = useState<Wallet[]>([]);
  const [form, setForm] = useState<DebtFormState | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [paymentDebt, setPaymentDebt] = useState<DebtRow | null>(null);

  const load = useCallback(async () => {
    const bundle = await loadDebtsPageData(createClient());

    if (bundle.debtError) {
      setError(isDebtMessageKey(bundle.debtError) ? t(bundle.debtError) : bundle.debtError);
    } else {
      setError(null);
    }

    setCurrency(bundle.currency);
    setDebts(bundle.debts);
    setPayments(bundle.payments);
    setCategories(bundle.categories);
    setWallets(bundle.wallets);
    setLoading(false);
  }, [t]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);

    return () => window.clearTimeout(timer);
  }, [load]);

  const rows = useMemo(() => buildDebtRows(debts, payments, todayKey()), [debts, payments]);

  const summary = useMemo(
    () =>
      summarizeDebts(
        rows.map((row) => ({
          direction: row.direction,
          principal: Number(row.principal),
          paid: row.paid,
        })),
      ),
    [rows],
  );

  async function handleSave() {
    if (!form) {
      return;
    }

    setSubmitting(true);
    setMessage(null);
    setError(null);

    try {
      await saveDebt(
        createClient(),
        {
          name: form.name,
          direction: form.direction,
          principal: Number(form.principal),
          categoryId: form.categoryId || null,
          walletId: form.walletId || null,
          openedOn: form.openedOn,
          notes: form.notes,
        },
        editingId ?? undefined,
      );
      setForm(null);
      setEditingId(null);
      setMessage(editingId ? t("debts.updated") : t("debts.saved"));
      await load();
    } catch (caught) {
      setError(translateCaught(caught, "debts.errSave"));
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(debtId: string) {
    if (!window.confirm(t("debts.deleteConfirm"))) {
      return;
    }

    setError(null);

    try {
      await deleteDebt(createClient(), debtId);
      setMessage(t("debts.deleted"));
      await load();
    } catch (caught) {
      setError(translateCaught(caught, "debts.errDelete"));
    }
  }

  async function handlePayment(amount: string, paidOn: string) {
    if (!paymentDebt) {
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await recordDebtPayment(
        createClient(),
        paymentDebt,
        { amount: Number(amount), paidOn },
        {
          payIOwe: t("debts.notePayIOwe", { name: paymentDebt.name }),
          payOwed: t("debts.notePayOwed", { name: paymentDebt.name }),
        },
      );
      setPaymentDebt(null);
      setMessage(
        paidOn > todayKey() ? t("debts.paymentScheduled") : t("debts.paymentRecorded"),
      );
      await load();
    } catch (caught) {
      setError(translateCaught(caught, "debts.errPaymentFailed"));
    } finally {
      setSubmitting(false);
    }
  }

  return {
    loading,
    submitting,
    error,
    message,
    currency,
    categories,
    wallets,
    rows,
    summary,
    form,
    editingId,
    paymentDebt,
    setForm,
    setPaymentDebt,
    openCreate: () => {
      setEditingId(null);
      setForm(emptyDebtForm());
    },
    openEdit: (debt: Debt) => {
      setEditingId(debt.id);
      setForm(debtToForm(debt));
    },
    closeForm: () => {
      setForm(null);
      setEditingId(null);
    },
    handleSave,
    handleDelete,
    handlePayment,
  };
}
