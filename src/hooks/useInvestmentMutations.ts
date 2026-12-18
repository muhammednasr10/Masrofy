"use client";

import { FormEvent, useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import type { InvestmentFormState } from "@/components/investments/InvestmentFormFields";
import type { InvestmentProfitFormState } from "@/components/investments/InvestmentProfitModal";
import type { InvestmentValueFormState } from "@/components/investments/InvestmentValueModal";
import { translateMaybeInvestmentMessage } from "@/lib/investments/message-keys";
import {
  appendSortedInvestment,
  deleteInvestmentAction,
  mergeSortedInvestment,
  moveInvestmentAction,
  persistInvestmentOrderAction,
  submitAddInvestment,
  submitDeleteInvestmentProfit,
  submitEditInvestment,
  submitInvestmentProfit,
  submitInvestmentValue,
} from "@/lib/investments/mutation-actions";
import {
  applyInvestmentProfitLocalState,
  applyInvestmentValueLocalState,
  closeInvestmentModalsForDeletedId,
  dropInvestmentLocalState,
} from "@/lib/investments/mutation-side-effects";
import type { Investment, InvestmentProfitEntry, InvestmentUpdate } from "@/lib/types/database";

type InvestmentMutationFeedback = {
  setError: (message: string | null) => void;
  setMessage: (message: string | null) => void;
  clearFeedback: () => void;
};

type UseInvestmentMutationsOptions = InvestmentMutationFeedback & {
  investments: Investment[];
  setInvestments: Dispatch<SetStateAction<Investment[]>>;
  profitEntriesByInvestment: Record<string, InvestmentProfitEntry[]>;
  setProfitEntriesByInvestment: Dispatch<SetStateAction<Record<string, InvestmentProfitEntry[]>>>;
  valueUpdatesByInvestment: Record<string, InvestmentUpdate[]>;
  setValueUpdatesByInvestment: Dispatch<SetStateAction<Record<string, InvestmentUpdate[]>>>;
  addForm: InvestmentFormState;
  editForm: InvestmentFormState | null;
  profitForm: InvestmentProfitFormState;
  valueForm: InvestmentValueFormState | null;
  editingInvestmentId: string | null;
  profitInvestmentId: string | null;
  valueInvestmentId: string | null;
  profitInvestment: Investment | null;
  valueInvestment: Investment | null;
  profitEntries: InvestmentProfitEntry[];
  closeAddModal: () => void;
  closeEditModal: () => void;
  closeProfitModal: () => void;
  closeValueModal: () => void;
  resetProfitForm: () => void;
  loadData: () => Promise<void>;
};

export function useInvestmentMutations({
  investments,
  setInvestments,
  setProfitEntriesByInvestment,
  setValueUpdatesByInvestment,
  addForm,
  editForm,
  profitForm,
  valueForm,
  editingInvestmentId,
  profitInvestmentId,
  valueInvestmentId,
  profitInvestment,
  valueInvestment,
  profitEntries,
  closeAddModal,
  closeEditModal,
  closeProfitModal,
  closeValueModal,
  resetProfitForm,
  loadData,
  setError,
  setMessage,
  clearFeedback,
}: UseInvestmentMutationsOptions) {
  const t = useTranslations();
  const reportError = useCallback(
    (message: string | null) => {
      setError(message ? translateMaybeInvestmentMessage(message, t) : null);
    },
    [setError, t],
  );
  const reportMessage = useCallback(
    (message: string | null) => {
      setMessage(message ? translateMaybeInvestmentMessage(message, t) : null);
    },
    [setMessage, t],
  );
  const [adding, setAdding] = useState(false);
  const [savingEdit, setSavingEdit] = useState(false);
  const [savingProfit, setSavingProfit] = useState(false);
  const [savingValue, setSavingValue] = useState(false);
  const [reorderingId, setReorderingId] = useState<string | null>(null);

  const persistOrder = useCallback(
    async (nextInvestments: Investment[]) => {
      const { ordered, error } = await persistInvestmentOrderAction(
        createClient(),
        nextInvestments,
      );

      if (error) {
        reportError(error);
        await loadData();
        return;
      }

      setInvestments(ordered ?? nextInvestments);
    },
    [loadData, reportError, setInvestments],
  );

  const handleAddSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      setAdding(true);
      clearFeedback();

      const result = await submitAddInvestment(event, createClient(), addForm, investments);

      if (!result.ok) {
        reportError(result.error);
        setAdding(false);
        return;
      }

      setInvestments((current) => appendSortedInvestment(current, result.investment));
      reportMessage(result.messageKey);
      closeAddModal();
      setAdding(false);
    },
    [addForm, investments, clearFeedback, closeAddModal, reportError, reportMessage, setInvestments],
  );

  const handleEditSubmit = useCallback(
    async (event: FormEvent<HTMLFormElement>) => {
      if (!editingInvestmentId || !editForm) {
        return;
      }

      setSavingEdit(true);
      clearFeedback();

      const result = await submitEditInvestment(
        event,
        createClient(),
        editingInvestmentId,
        editForm,
      );

      if (!result.ok) {
        reportError(result.error);
        setSavingEdit(false);
        return;
      }

      setInvestments((current) =>
        mergeSortedInvestment(current, result.investment, editingInvestmentId),
      );
      reportMessage(result.messageKey);
      closeEditModal();
      setSavingEdit(false);
    },
    [
      editingInvestmentId,
      editForm,
      clearFeedback,
      closeEditModal,
      reportError,
      reportMessage,
      setInvestments,
    ],
  );

  const handleProfitSubmit = useCallback(async () => {
    if (!profitInvestmentId || !profitInvestment) {
      return;
    }

    setSavingProfit(true);
    clearFeedback();

    const result = await submitInvestmentProfit(
      createClient(),
      profitInvestment,
      profitForm,
      profitEntries,
    );

    if (!result.ok) {
      reportError(result.error);
      setSavingProfit(false);
      return;
    }

    applyInvestmentProfitLocalState({
      investmentId: profitInvestmentId,
      investment: result.investment,
      entries: result.entries,
      setProfitEntriesByInvestment,
      setInvestments,
    });
    resetProfitForm();
    reportMessage(result.messageKey);
    setSavingProfit(false);
  }, [
    profitInvestmentId,
    profitInvestment,
    profitForm,
    profitEntries,
    clearFeedback,
    resetProfitForm,
    reportError,
    reportMessage,
    setProfitEntriesByInvestment,
    setInvestments,
  ]);

  const handleDeleteProfitEntry = useCallback(
    async (entryId: string) => {
      if (!profitInvestmentId || !profitInvestment) {
        return;
      }

      clearFeedback();
      const result = await submitDeleteInvestmentProfit(
        createClient(),
        profitInvestment,
        entryId,
        profitEntries,
      );

      if (!result.ok) {
        reportError(result.error);
        return;
      }

      applyInvestmentProfitLocalState({
        investmentId: profitInvestmentId,
        investment: result.investment,
        entries: result.entries,
        setProfitEntriesByInvestment,
        setInvestments,
      });
      reportMessage(result.messageKey);
    },
    [
      profitInvestmentId,
      profitInvestment,
      profitEntries,
      clearFeedback,
      reportError,
      reportMessage,
      setProfitEntriesByInvestment,
      setInvestments,
    ],
  );

  const handleValueSubmit = useCallback(async () => {
    if (!valueInvestmentId || !valueInvestment || !valueForm) {
      return;
    }

    setSavingValue(true);
    clearFeedback();

    const result = await submitInvestmentValue(
      createClient(),
      valueInvestment,
      valueForm.currentValue,
      valueForm.note.trim() || null,
    );

    if (!result.ok) {
      reportError(result.error);
      setSavingValue(false);
      return;
    }

    applyInvestmentValueLocalState({
      investmentId: valueInvestmentId,
      investment: result.investment,
      updateRow: result.updateRow,
      setValueUpdatesByInvestment,
      setInvestments,
    });
    reportMessage(result.messageKey);
    closeValueModal();
    setSavingValue(false);
  }, [
    valueInvestmentId,
    valueInvestment,
    valueForm,
    clearFeedback,
    closeValueModal,
    reportError,
    reportMessage,
    setValueUpdatesByInvestment,
    setInvestments,
  ]);

  const handleMoveInvestment = useCallback(
    async (investmentId: string, direction: "up" | "down") => {
      const nextInvestments = moveInvestmentAction(investments, investmentId, direction);

      if (!nextInvestments) {
        return;
      }

      setReorderingId(investmentId);
      await persistOrder(nextInvestments);
      setReorderingId(null);
    },
    [investments, persistOrder],
  );

  const handleDelete = useCallback(
    async (id: string) => {
      const result = await deleteInvestmentAction(createClient(), id);

      if (!result.ok) {
        reportError(result.error);
        return;
      }

      closeInvestmentModalsForDeletedId({
        id,
        editingInvestmentId,
        profitInvestmentId,
        valueInvestmentId,
        closeEditModal,
        closeProfitModal,
        closeValueModal,
      });

      const remaining = dropInvestmentLocalState(
        id,
        investments,
        setInvestments,
        setProfitEntriesByInvestment,
      );
      await persistOrder(remaining);
      reportMessage("investments.msgDeleted");
    },
    [
      investments,
      editingInvestmentId,
      profitInvestmentId,
      valueInvestmentId,
      closeEditModal,
      closeProfitModal,
      closeValueModal,
      persistOrder,
      reportError,
      reportMessage,
      setInvestments,
      setProfitEntriesByInvestment,
    ],
  );

  return {
    adding,
    savingEdit,
    savingProfit,
    savingValue,
    reorderingId,
    handleAddSubmit,
    handleEditSubmit,
    handleProfitSubmit,
    handleValueSubmit,
    handleDeleteProfitEntry,
    handleMoveInvestment,
    handleDelete,
  };
}