import type { Dispatch, SetStateAction } from "react";
import type {
  Investment,
  InvestmentProfitEntry,
  InvestmentUpdate,
} from "@/lib/types/database";
import {
  removeInvestmentFromList,
  replaceInvestmentInList,
} from "@/lib/investments/mutation-flows";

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

export function applyInvestmentProfitLocalState(input: {
  investmentId: string;
  investment: Investment;
  entries: InvestmentProfitEntry[];
  setProfitEntriesByInvestment: Dispatch<SetStateAction<Record<string, InvestmentProfitEntry[]>>>;
  setInvestments: Dispatch<SetStateAction<Investment[]>>;
}) {
  input.setProfitEntriesByInvestment((current) => ({
    ...current,
    [input.investmentId]: input.entries,
  }));
  input.setInvestments((current) =>
    replaceInvestmentInList(current, input.investmentId, input.investment),
  );
}

export function applyInvestmentValueLocalState(input: {
  investmentId: string;
  investment: Investment;
  updateRow: InvestmentUpdate | null;
  setValueUpdatesByInvestment: Dispatch<SetStateAction<Record<string, InvestmentUpdate[]>>>;
  setInvestments: Dispatch<SetStateAction<Investment[]>>;
}) {
  if (input.updateRow) {
    input.setValueUpdatesByInvestment((current) => ({
      ...current,
      [input.investmentId]: [input.updateRow!, ...(current[input.investmentId] ?? [])],
    }));
  }

  input.setInvestments((current) =>
    replaceInvestmentInList(current, input.investmentId, input.investment),
  );
}
