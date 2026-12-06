import {
  getCustodyWalletRemaining,
  type CustodyAllocation,
} from "@/lib/custody/balance";
import { roundMoney } from "@/lib/utils/money";

export type CustodyFundingDraftLine = {
  id: string;
  custodyId: string;
  amount: string;
};

export type CustodyFundingReadyLine = {
  custodyId: string;
  amount: number;
};

export type CustodyFundingOption = {
  custodyId: string;
  personName: string;
  remainingOnWallet: number;
};

export function createCustodyFundingDraftLine(
  custodyId = "",
): CustodyFundingDraftLine {
  return {
    id: crypto.randomUUID(),
    custodyId,
    amount: "",
  };
}

export function sumCustodyFunding(lines: Array<{ amount: number }>) {
  return roundMoney(lines.reduce((sum, line) => sum + Number(line.amount || 0), 0));
}

export function personalShareFromFunding(expenseAmount: number, custodyTotal: number) {
  return roundMoney(Math.max(0, Number(expenseAmount) - Number(custodyTotal)));
}

export function validateCustodyFunding(input: {
  expenseAmount: number;
  funding: CustodyFundingReadyLine[];
  walletId: string;
  allocations: CustodyAllocation[];
  options: CustodyFundingOption[];
}): string | null {
  const expenseAmount = roundMoney(input.expenseAmount);
  if (!(expenseAmount > 0)) {
    return "مبلغ المعاملة لازم يكون أكبر من صفر.";
  }

  if (input.funding.length === 0) {
    return null;
  }

  const seen = new Set<string>();
  let custodyTotal = 0;

  for (const line of input.funding) {
    if (!line.custodyId) {
      return "اختَر صاحب الأمانة في تمويل المعاملة.";
    }

    if (seen.has(line.custodyId)) {
      return "نفس الأمانة متكررة أكتر من مرة في التمويل.";
    }
    seen.add(line.custodyId);

    const amount = roundMoney(line.amount);
    if (!(amount > 0)) {
      return "مبلغ التمويل من الأمانة لازم يكون أكبر من صفر.";
    }

    const option = input.options.find((row) => row.custodyId === line.custodyId);
    if (!option) {
      return "الأمانة المختارة مش متاحة على المحفظة دي.";
    }

    const remaining = getCustodyWalletRemaining(
      line.custodyId,
      input.walletId,
      input.allocations,
    );

    if (amount > remaining + 0.001) {
      return `مبلغ أمانة (${option.personName}) أكبر من المتبقي (${remaining}).`;
    }

    custodyTotal += amount;
  }

  custodyTotal = roundMoney(custodyTotal);
  if (custodyTotal > expenseAmount + 0.001) {
    return "مجموع التمويل من الأمانات أكبر من مبلغ المعاملة.";
  }

  return null;
}

export function parseCustodyFundingDraft(
  drafts: CustodyFundingDraftLine[] | undefined,
): { error: string | null; lines: CustodyFundingReadyLine[] } {
  if (!drafts || drafts.length === 0) {
    return { error: null, lines: [] };
  }

  const lines: CustodyFundingReadyLine[] = [];

  for (const draft of drafts) {
    if (!draft.custodyId && !draft.amount.trim()) {
      continue;
    }

    if (!draft.custodyId) {
      return { error: "اختَر صاحب الأمانة في تمويل المعاملة.", lines: [] };
    }

    const amount = Number(draft.amount);
    if (!Number.isFinite(amount) || amount <= 0) {
      return { error: "اكتب مبلغ تمويل أمانة أكبر من صفر.", lines: [] };
    }

    lines.push({ custodyId: draft.custodyId, amount: roundMoney(amount) });
  }

  return { error: null, lines };
}

export function buildCustodyFundingOptions(input: {
  walletId: string;
  custodies: Array<{ id: string; person_name: string; status: string }>;
  allocations: CustodyAllocation[];
}): CustodyFundingOption[] {
  if (!input.walletId) {
    return [];
  }

  const options: CustodyFundingOption[] = [];

  for (const custody of input.custodies) {
    if (custody.status === "closed") {
      continue;
    }

    const remainingOnWallet = getCustodyWalletRemaining(
      custody.id,
      input.walletId,
      input.allocations,
    );

    if (!(remainingOnWallet > 0)) {
      continue;
    }

    options.push({
      custodyId: custody.id,
      personName: custody.person_name,
      remainingOnWallet,
    });
  }

  return options.sort((a, b) => a.personName.localeCompare(b.personName, "ar"));
}
