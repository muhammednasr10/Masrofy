import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildCustodyFundingOptions,
  personalShareFromFunding,
  sumCustodyFunding,
  type CustodyFundingReadyLine,
} from "@/lib/custody/funding";
import { readCustodyHardBlock } from "@/lib/custody/hard-block-prefs";
import { checkPersonalAvailableSpend } from "@/lib/custody/personal-available-warning";
import { runPersonalAvailableSpendGuard } from "@/lib/custody/run-spend-guard";
import { isCustodyLinkedCategory } from "@/lib/custody/custody-categories";
import type { ReadyTransactionDraft } from "@/lib/expenses/batch-draft";
import type { ExpenseTransactionCommandContext } from "@/lib/expenses/commands/context";
import type { Category, Transaction, Wallet } from "@/lib/types/database";
import { formatCurrency } from "@/lib/utils/format";
import {
  checkCashBalanceSpend,
  runCashBalanceSpendGuard,
} from "@/lib/wallets/cash-balance-guard";
import { readCashBalanceHardBlock } from "@/lib/wallets/cash-hard-block-prefs";
import { assertWalletSpendIntegrity } from "@/lib/wallets/spend-integrity";

type AllocationRow = {
  custody_id: string;
  wallet_id: string;
  amount_remaining: number;
};

async function loadWalletAllocations(supabase: SupabaseClient): Promise<AllocationRow[]> {
  const { data } = await supabase
    .from("custody_wallet_balances")
    .select("custody_id, wallet_id, amount_remaining");
  return (data ?? []).map((row) => ({
    custody_id: row.custody_id as string,
    wallet_id: row.wallet_id as string,
    amount_remaining: Number(row.amount_remaining),
  }));
}

/** Cash + personal-available guards for a single expense create/edit. */
export async function runSingleExpenseSpendPreflight(input: {
  supabase: SupabaseClient;
  context: ExpenseTransactionCommandContext;
  wallet: Wallet | null | undefined;
  amount: number;
  cashSpendAmount: number;
  initialFunding: CustodyFundingReadyLine[];
}): Promise<{ proceed: boolean; resolvedFunding: CustodyFundingReadyLine[] }> {
  const formatAmount = (value: number) => formatCurrency(value, input.context.data.currency);
  let resolvedFunding = input.initialFunding;

  const cashCheck = checkCashBalanceSpend({
    wallet: input.wallet,
    transactions: input.context.data.balanceTransactions as Transaction[],
    amount: input.cashSpendAmount,
  });
  if (
    !runCashBalanceSpendGuard({
      check: cashCheck,
      formatAmount,
      locale: "ar",
    })
  ) {
    return { proceed: false, resolvedFunding };
  }

  const allocations = await loadWalletAllocations(input.supabase);
  const { data: custodyRows } = await input.supabase
    .from("custodies")
    .select("id, person_name, status");

  const personalAmount = personalShareFromFunding(
    input.amount,
    sumCustodyFunding(resolvedFunding),
  );
  const check = checkPersonalAvailableSpend({
    wallet: input.wallet,
    transactions: input.context.data.balanceTransactions as Transaction[],
    allocations,
    amount: personalAmount,
  });

  if (check.exceeds && resolvedFunding.length === 0) {
    const options = buildCustodyFundingOptions({
      walletId: input.context.walletId,
      custodies: (custodyRows ?? []) as Array<{
        id: string;
        person_name: string;
        status: string;
      }>,
      allocations,
    });
    const prompted = runPersonalAvailableSpendGuard({
      check,
      options,
      formatAmount,
      locale: "ar",
    });
    if (!prompted.proceed) {
      return { proceed: false, resolvedFunding };
    }
    if (prompted.funding.length > 0) {
      resolvedFunding = prompted.funding;
    }
  } else if (check.exceeds && readCustodyHardBlock()) {
    input.context.setError(
      `expenses.errPersonalHardBlock|${formatCurrency(check.personalAvailable, input.context.data.currency)}`,
    );
    return { proceed: false, resolvedFunding };
  }

  const personalShare = personalShareFromFunding(
    input.amount,
    sumCustodyFunding(resolvedFunding),
  );
  if (
    input.wallet?.id &&
    (readCashBalanceHardBlock() || readCustodyHardBlock())
  ) {
    const serverCheck = await assertWalletSpendIntegrity(input.supabase, {
      walletId: input.wallet.id,
      cashAmount: input.cashSpendAmount,
      personalShare: readCustodyHardBlock() ? personalShare : null,
    });
    if (!serverCheck.ok) {
      input.context.setError(serverCheck.key);
      return { proceed: false, resolvedFunding };
    }
  }

  return { proceed: true, resolvedFunding };
}

/** Sum non-custody expense lines by wallet and confirm cash overdrafts. */
export function runBatchCashSpendPreflight(input: {
  context: ExpenseTransactionCommandContext;
  lines: ReadyTransactionDraft[];
  categoryById: Map<string, Category>;
}): boolean {
  const spendByWallet = new Map<string, number>();
  for (const line of input.lines) {
    if (line.type !== "expense") {
      continue;
    }
    const category = line.categoryId ? input.categoryById.get(line.categoryId) : null;
    if (isCustodyLinkedCategory(category)) {
      continue;
    }
    const walletId = line.walletId || input.context.walletId;
    spendByWallet.set(walletId, (spendByWallet.get(walletId) ?? 0) + Number(line.amount));
  }

  for (const [walletId, spendAmount] of spendByWallet) {
    const wallet = input.context.data.wallets.find((row) => row.id === walletId) ?? null;
    const cashCheck = checkCashBalanceSpend({
      wallet,
      transactions: input.context.data.balanceTransactions as Transaction[],
      amount: spendAmount,
    });
    if (
      !runCashBalanceSpendGuard({
        check: cashCheck,
        formatAmount: (value) => formatCurrency(value, input.context.data.currency),
        locale: "ar",
      })
    ) {
      return false;
    }
  }

  return true;
}

/**
 * Soft/hard personal-available checks for batch expense lines.
 * Unfunded lines use the full amount as personal share so reserved custody cash
 * is not spent without a confirm/block.
 */
export async function runBatchCustodyFundingPreflight(input: {
  supabase: SupabaseClient;
  context: ExpenseTransactionCommandContext;
  lines: ReadyTransactionDraft[];
  categoryById?: Map<string, Category>;
}): Promise<boolean> {
  const allocations = await loadWalletAllocations(input.supabase);
  const formatAmount = (value: number) => formatCurrency(value, input.context.data.currency);

  for (const line of input.lines) {
    if (line.type !== "expense") {
      continue;
    }

    const category = line.categoryId
      ? input.categoryById?.get(line.categoryId) ??
        input.context.data.categories.find((row) => row.id === line.categoryId) ??
        null
      : null;
    if (isCustodyLinkedCategory(category)) {
      continue;
    }

    const wallet =
      input.context.data.wallets.find((row) => row.id === (line.walletId || input.context.walletId)) ??
      null;
    const funding = line.custodyFunding ?? [];
    const personalAmount = personalShareFromFunding(line.amount, sumCustodyFunding(funding));
    const check = checkPersonalAvailableSpend({
      wallet,
      transactions: input.context.data.balanceTransactions as Transaction[],
      allocations,
      amount: personalAmount,
    });

    if (!check.exceeds) {
      continue;
    }

    if (funding.length === 0 && readCustodyHardBlock()) {
      input.context.setError(
        `expenses.errPersonalHardBlock|${formatCurrency(check.personalAvailable, input.context.data.currency)}`,
      );
      return false;
    }

    const prompted = runPersonalAvailableSpendGuard({
      check,
      options: [],
      formatAmount,
      locale: "ar",
    });
    if (!prompted.proceed) {
      return false;
    }
  }

  return true;
}
