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
  sortInvestments,
  validateInvestmentForm,
  validateInvestmentProfitForm,
} from "@/lib/investments";
import {
  appendSortedInvestment,
  deleteInvestmentProfitEntry,
  deleteInvestmentRecord,
  insertInvestment,
  insertInvestmentProfitEntry,
  mergeSortedInvestment,
  moveInvestmentInList,
  syncVariableInvestmentValue,
  updateInvestmentCurrentValue,
  updateInvestmentRecord,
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

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      reportError("investments.errLoginRequired");
      setAdding(false);
      return;
    }

    const validationError = validateInvestmentForm(addForm);

    if (validationError) {
      reportError(validationError);
      setAdding(false);
      return;
    }

    const { investment, error: insertError } = await insertInvestment(
      supabase,
      user.id,
      addForm,
      investments,
    );

    if (insertError || !investment) {
      reportError(insertError?.message ?? null);
      setAdding(false);
      return;
    }

    setInvestments((current) => appendSortedInvestment(current, investment));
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

    const validationError = validateInvestmentForm(editForm);

    if (validationError) {
      reportError(validationError);
      setSavingEdit(false);
      return;
    }

    const supabase = createClient();
    const { investment, error: updateError } = await updateInvestmentRecord(
      supabase,
      editingInvestmentId,
      editForm,
    );

    if (updateError || !investment) {
      reportError(updateError?.message ?? null);
      setSavingEdit(false);
      return;
    }

    setInvestments((current) =>
      mergeSortedInvestment(current, investment, editingInvestmentId),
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

    const validationError = validateInvestmentProfitForm(profitForm);

    if (validationError) {
      reportError(validationError);
      setSavingProfit(false);
      return;
    }

    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      reportError("investments.errLoginRequired");
      setSavingProfit(false);
      return;
    }

    const { entry, error: insertError } = await insertInvestmentProfitEntry(
      supabase,
      user.id,
      profitInvestmentId,
      profitForm,
    );

    if (insertError || !entry) {
      reportError(insertError?.message ?? null);
      setSavingProfit(false);
      return;
    }

    const nextEntries = [entry, ...profitEntries];
    setProfitEntriesByInvestment((current) => ({
      ...current,
      [profitInvestmentId]: nextEntries,
    }));

    const { investment: updatedInvestment, error: updateError } =
      await syncVariableInvestmentValue(supabase, profitInvestment, nextEntries);

    if (updateError || !updatedInvestment) {
      reportError(updateError?.message ?? null);
      setSavingProfit(false);
      return;
    }

    setInvestments((current) =>
      sortInvestments(
        current.map((investment) =>
          investment.id === profitInvestmentId ? updatedInvestment : investment,
        ),
      ),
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
    const supabase = createClient();
    const { error: deleteError } = await deleteInvestmentProfitEntry(supabase, entryId);

    if (deleteError) {
      reportError(deleteError.message);
      return;
    }

    const nextEntries = profitEntries.filter((entry) => entry.id !== entryId);
    setProfitEntriesByInvestment((current) => ({
      ...current,
      [profitInvestmentId]: nextEntries,
    }));

    const { investment: updatedInvestment, error: updateError } =
      await syncVariableInvestmentValue(supabase, profitInvestment, nextEntries);

    if (updateError || !updatedInvestment) {
      reportError(updateError?.message ?? null);
      return;
    }

    setInvestments((current) =>
      sortInvestments(
        current.map((investment) =>
          investment.id === profitInvestmentId ? updatedInvestment : investment,
        ),
      ),
    );
    reportMessage("investments.msgEntryDeleted");
  }

  async function handleValueSubmit() {
    if (!valueInvestmentId || !valueInvestment || !valueForm) {
      return;
    }

    const nextValue = Number(valueForm.currentValue);

    if (Number.isNaN(nextValue) || nextValue < 0) {
      reportError("investments.errCurrentValue");
      return;
    }

    setSavingValue(true);
    clearFeedback();

    const supabase = createClient();
    const { investment, updateRow, error: updateError } = await updateInvestmentCurrentValue(
      supabase,
      valueInvestment,
      nextValue,
      valueForm.note.trim() || null,
    );

    if (updateError || !investment) {
      reportError(updateError?.message ?? null);
      setSavingValue(false);
      return;
    }

    if (updateRow) {
      setValueUpdatesByInvestment((current) => ({
        ...current,
        [valueInvestmentId]: [updateRow, ...(current[valueInvestmentId] ?? [])],
      }));
    }

    setInvestments((current) =>
      sortInvestments(
        current.map((row) => (row.id === valueInvestmentId ? investment : row)),
      ),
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
    const supabase = createClient();
    const { error: deleteError } = await deleteInvestmentRecord(supabase, id);

    if (deleteError) {
      reportError(deleteError.message);
      return;
    }

    if (editingInvestmentId === id) {
      closeEditModal();
    }

    if (profitInvestmentId === id) {
      closeProfitModal();
    }

    if (valueInvestmentId === id) {
      closeValueModal();
    }

    const remaining = sortInvestments(investments.filter((investment) => investment.id !== id));
    setInvestments(remaining);
    setProfitEntriesByInvestment((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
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
