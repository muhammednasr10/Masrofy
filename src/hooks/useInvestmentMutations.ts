"use client";

import { FormEvent, useCallback, useState, type Dispatch, type SetStateAction } from "react";
import { useTranslations } from "@/components/i18n/LocaleProvider";
import { createClient } from "@/lib/supabase/client";
import type { InvestmentFormState } from "@/components/investments/InvestmentFormFields";
import type { InvestmentProfitFormState } from "@/components/investments/InvestmentProfitModal";
import type { InvestmentValueFormState } from "@/components/investments/InvestmentValueModal";
import { translateMaybeInvestmentMessage } from "@/lib/investments/message-keys";
import type { Investment, InvestmentProfitEntry, InvestmentUpdate } from "@/lib/types/database";
import {
  addInvestmentFlow,
  addInvestmentProfitFlow,
  deleteInvestmentFlow,
  deleteInvestmentProfitFlow,
  editInvestmentFlow,
  replaceInvestmentInList,
  updateInvestmentValueFlow,
} from "@/lib/investments/mutation-flows";
import {
  closeInvestmentModalsForDeletedId,
  dropInvestmentLocalState,
} from "@/lib/investments/mutation-side-effects";
import {
  appendSortedInvestment,
  mergeSortedInvestment,
  moveInvestmentInList,
} from "@/lib/investments/mutations";
import { persistInvestmentOrder } from "@/lib/investments/order";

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
      const supabase = createClient();

      try {
        const ordered = await persistInvestmentOrder(supabase, nextInvestments);
        setInvestments(ordered);
      } catch (caught) {
        reportError(caught instanceof Error ? caught.message : String(caught));
        await loadData();
      }
    },
    [loadData, reportError, setInvestments],
  );

  async function handleAddSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAdding(true);
    clearFeedback();

    const result = await addInvestmentFlow(createClient(), addForm, investments);

    if (!result.ok) {
      reportError(result.error);
      setAdding(false);
      return;
    }

    setInvestments((current) => appendSortedInvestment(current, result.investment));
    reportMessage("investments.msgAdded");
    closeAddModal();
    setAdding(false);
  }

  async function handleEditSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!editingInvestmentId || !editForm) {
      return;
    }

    setSavingEdit(true);
    clearFeedback();

    const result = await editInvestmentFlow(createClient(), editingInvestmentId, editForm);

    if (!result.ok) {
      reportError(result.error);
      setSavingEdit(false);
      return;
    }

    setInvestments((current) =>
      mergeSortedInvestment(current, result.investment, editingInvestmentId),
    );
    reportMessage("investments.msgUpdated");
    closeEditModal();
    setSavingEdit(false);
  }

  async function handleProfitSubmit() {
    if (!profitInvestmentId || !profitInvestment) {
      return;
    }

    setSavingProfit(true);
    clearFeedback();

    const result = await addInvestmentProfitFlow(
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

    setProfitEntriesByInvestment((current) => ({
      ...current,
      [profitInvestmentId]: result.entries,
    }));
    setInvestments((current) =>
      replaceInvestmentInList(current, profitInvestmentId, result.investment),
    );
    resetProfitForm();
    reportMessage("investments.msgProfitLogged");
    setSavingProfit(false);
  }

  async function handleDeleteProfitEntry(entryId: string) {
    if (!profitInvestmentId || !profitInvestment) {
      return;
    }

    clearFeedback();
    const result = await deleteInvestmentProfitFlow(
      createClient(),
      profitInvestment,
      entryId,
      profitEntries,
    );

    if (!result.ok) {
      reportError(result.error);
      return;
    }

    setProfitEntriesByInvestment((current) => ({
      ...current,
      [profitInvestmentId]: result.entries,
    }));
    setInvestments((current) =>
      replaceInvestmentInList(current, profitInvestmentId, result.investment),
    );
    reportMessage("investments.msgEntryDeleted");
  }

  async function handleValueSubmit() {
    if (!valueInvestmentId || !valueInvestment || !valueForm) {
      return;
    }

    setSavingValue(true);
    clearFeedback();

    const result = await updateInvestmentValueFlow(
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

    if (result.updateRow) {
      setValueUpdatesByInvestment((current) => ({
        ...current,
        [valueInvestmentId]: [result.updateRow!, ...(current[valueInvestmentId] ?? [])],
      }));
    }

    setInvestments((current) =>
      replaceInvestmentInList(current, valueInvestmentId, result.investment),
    );
    reportMessage("investments.msgValueUpdated");
    closeValueModal();
    setSavingValue(false);
  }

  async function handleMoveInvestment(investmentId: string, direction: "up" | "down") {
    const nextInvestments = moveInvestmentInList(investments, investmentId, direction);

    if (!nextInvestments) {
      return;
    }

    setReorderingId(investmentId);
    await persistOrder(nextInvestments);
    setReorderingId(null);
  }

  async function handleDelete(id: string) {
    const result = await deleteInvestmentFlow(createClient(), id);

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
  }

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
