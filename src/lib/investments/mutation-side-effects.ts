import type { Dispatch, SetStateAction } from "react";
import type { Investment, InvestmentProfitEntry } from "@/lib/types/database";
import { removeInvestmentFromList } from "@/lib/investments/mutation-flows";

export function closeInvestmentModalsForDeletedId(input: {
  id: string;
  editingInvestmentId: string | null;
  profitInvestmentId: string | null;
  valueInvestmentId: string | null;
  closeEditModal: () => void;
  closeProfitModal: () => void;
  closeValueModal: () => void;
}) {
  if (input.editingInvestmentId === input.id) {
    input.closeEditModal();
  }

  if (input.profitInvestmentId === input.id) {
    input.closeProfitModal();
  }

  if (input.valueInvestmentId === input.id) {
    input.closeValueModal();
  }
}

export function dropInvestmentLocalState(
  id: string,
  investments: Investment[],
  setInvestments: Dispatch<SetStateAction<Investment[]>>,
  setProfitEntriesByInvestment: Dispatch<SetStateAction<Record<string, InvestmentProfitEntry[]>>>,
) {
  const remaining = removeInvestmentFromList(investments, id);
  setInvestments(remaining);
  setProfitEntriesByInvestment((current) => {
    const next = { ...current };
    delete next[id];
    return next;
  });
  return remaining;
}
