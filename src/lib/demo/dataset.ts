import { getMonthRange } from "@/lib/calendar";
import { formatLocalDate, parseLocalDate } from "@/lib/calendar/dates";
import { roundMoney } from "@/lib/utils/money";
import { buildSavingsGoalPayload } from "@/lib/savings/form";
import {
  DEMO_CATEGORY_DEFS,
  DEMO_CURRENCY,
  DEMO_SEED_NOTE_PREFIX,
  DEMO_WALLET_DEFS,
  type DemoCategoryKey,
  type DemoWalletKey,
} from "@/lib/demo/constants";

export type DemoMonthKey = "current" | "previous";

export type DemoDatasetWallet = {
  key: DemoWalletKey;
  name: string;
  wallet_type: "cash" | "bank" | "wallet";
  icon: string;
  color: string;
  opening_balance: number;
  is_default: boolean;
  sort_order: number;
};

export type DemoDatasetCategory = {
  key: DemoCategoryKey;
  name: string;
  icon: string;
  color: string;
  flow: "income" | "expense";
  sort_order: number;
};

export type DemoDatasetTransaction = {
  walletKey: DemoWalletKey;
  categoryKey: DemoCategoryKey;
  amount: number;
  type: "income" | "expense";
  note: string;
  transaction_date: string;
  month: DemoMonthKey;
};

export type DemoDatasetTransfer = {
  fromWalletKey: DemoWalletKey;
  toWalletKey: DemoWalletKey;
  amount: number;
  note: string;
  transaction_date: string;
  month: DemoMonthKey;
};

export type DemoDatasetPlanItem = {
  categoryKey: DemoCategoryKey;
  planned_amount: number;
};

export type DemoDatasetPlan = {
  month: DemoMonthKey;
  plan_month: string;
  planned_income: number;
  notes: string;
  items: DemoDatasetPlanItem[];
};

export type DemoDatasetRecurring = {
  title: string;
  walletKey: DemoWalletKey;
  categoryKey: DemoCategoryKey | null;
  amount: number;
  type: "income" | "expense";
  note: string;
  frequency: "monthly";
  start_date: string;
  next_due_date: string;
};

export type DemoDatasetSavingsGoal = ReturnType<typeof buildSavingsGoalPayload> & {
  key: "emergency" | "vacation";
};

export type DemoDatasetDebt = {
  name: string;
  direction: "i_owe";
  principal: number;
  opened_on: string;
  notes: string;
};

export type DemoDataset = {
  referenceDate: string;
  currency: typeof DEMO_CURRENCY;
  currentMonth: { start: string; end: string; label: string };
  previousMonth: { start: string; end: string; label: string };
  wallets: DemoDatasetWallet[];
  categories: DemoDatasetCategory[];
  transactions: DemoDatasetTransaction[];
  transfers: DemoDatasetTransfer[];
  plans: DemoDatasetPlan[];
  savingsGoals: DemoDatasetSavingsGoal[];
  recurring: DemoDatasetRecurring[];
  debts: DemoDatasetDebt[];
};

type MonthTemplateTx = {
  day: number;
  walletKey: DemoWalletKey;
  categoryKey: DemoCategoryKey;
  amount: number;
  type: "income" | "expense";
  note: string;
};

type MonthTemplateTransfer = {
  day: number;
  fromWalletKey: DemoWalletKey;
  toWalletKey: DemoWalletKey;
  amount: number;
  note: string;
};

/** Clamp `day` into the calendar month that starts at `monthStart` (YYYY-MM-DD). */
export function dateInMonth(monthStart: string, day: number): string {
  const start = parseLocalDate(monthStart);
  const year = start.getFullYear();
  const monthIndex = start.getMonth();
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const clamped = Math.min(Math.max(1, Math.trunc(day)), lastDay);
  return formatLocalDate(new Date(year, monthIndex, clamped));
}

function note(text: string) {
  return `${DEMO_SEED_NOTE_PREFIX} ${text}`;
}

function monthTemplates(): {
  transactions: MonthTemplateTx[];
  transfers: MonthTemplateTransfer[];
} {
  return {
    transactions: [
      {
        day: 1,
        walletKey: "bank",
        categoryKey: "salary",
        amount: 15000,
        type: "income",
        note: note("راتب شهري"),
      },
      {
        day: 15,
        walletKey: "bank",
        categoryKey: "extra_income",
        amount: 750,
        type: "income",
        note: note("دخل إضافي / فريلانس"),
      },
      // Food — keep early-month rows so short current months still have spend
      { day: 2, walletKey: "cash", categoryKey: "food", amount: 180, type: "expense", note: note("فطور ومشروبات") },
      { day: 4, walletKey: "bank", categoryKey: "food", amount: 320, type: "expense", note: note("بقالة أسبوعية") },
      { day: 8, walletKey: "cash", categoryKey: "food", amount: 95, type: "expense", note: note("غداء خارج المنزل") },
      { day: 12, walletKey: "bank", categoryKey: "food", amount: 410, type: "expense", note: note("تسوق سوبرماركت") },
      { day: 17, walletKey: "cash", categoryKey: "food", amount: 140, type: "expense", note: note("قهوة ووجبات خفيفة") },
      { day: 22, walletKey: "bank", categoryKey: "food", amount: 280, type: "expense", note: note("عشاء عائلي") },
      { day: 27, walletKey: "cash", categoryKey: "food", amount: 160, type: "expense", note: note("خضار وفواكه") },
      // Transport — actual will exceed a tighter plan
      { day: 3, walletKey: "ewallet", categoryKey: "transport", amount: 85, type: "expense", note: note("موصلات للعمل") },
      { day: 5, walletKey: "cash", categoryKey: "transport", amount: 120, type: "expense", note: note("أوبر / تاكسي") },
      { day: 9, walletKey: "ewallet", categoryKey: "transport", amount: 70, type: "expense", note: note("بنزين / مواصلات") },
      { day: 14, walletKey: "cash", categoryKey: "transport", amount: 95, type: "expense", note: note("مواصلات نهاية الأسبوع") },
      { day: 20, walletKey: "ewallet", categoryKey: "transport", amount: 110, type: "expense", note: note("انتقالات") },
      { day: 26, walletKey: "cash", categoryKey: "transport", amount: 80, type: "expense", note: note("مواصلات") },
      // Bills / home / health
      { day: 7, walletKey: "bank", categoryKey: "bills", amount: 350, type: "expense", note: note("فاتورة إنترنت") },
      { day: 16, walletKey: "bank", categoryKey: "bills", amount: 220, type: "expense", note: note("فاتورة كهرباء") },
      { day: 10, walletKey: "bank", categoryKey: "home", amount: 450, type: "expense", note: note("مستلزمات منزل") },
      { day: 18, walletKey: "cash", categoryKey: "health", amount: 260, type: "expense", note: note("صيدلية") },
      // Entertainment — tuned so planned ≈ actual / 0.9
      { day: 4, walletKey: "ewallet", categoryKey: "entertainment", amount: 150, type: "expense", note: note("اشتراك ترفيه") },
      { day: 11, walletKey: "cash", categoryKey: "entertainment", amount: 180, type: "expense", note: note("سينما / خروج") },
      { day: 19, walletKey: "bank", categoryKey: "entertainment", amount: 120, type: "expense", note: note("ألعاب وتطبيقات") },
      { day: 25, walletKey: "ewallet", categoryKey: "entertainment", amount: 90, type: "expense", note: note("ترفيه خفيف") },
    ],
    transfers: [
      {
        day: 4,
        fromWalletKey: "bank",
        toWalletKey: "cash",
        amount: 1000,
        note: note("سحب كاش من البنك"),
      },
      {
        day: 6,
        fromWalletKey: "bank",
        toWalletKey: "ewallet",
        amount: 600,
        note: note("شحن المحفظة الإلكترونية"),
      },
      {
        day: 21,
        fromWalletKey: "ewallet",
        toWalletKey: "cash",
        amount: 150,
        note: note("سحب من المحفظة لكاش"),
      },
    ],
  };
}

function sumCategoryActual(
  transactions: DemoDatasetTransaction[],
  month: DemoMonthKey,
  categoryKey: DemoCategoryKey,
) {
  return roundMoney(
    transactions
      .filter(
        (tx) =>
          tx.month === month && tx.type === "expense" && tx.categoryKey === categoryKey,
      )
      .reduce((total, tx) => total + tx.amount, 0),
  );
}

function buildPlanItems(
  transactions: DemoDatasetTransaction[],
  month: DemoMonthKey,
): DemoDatasetPlanItem[] {
  const foodActual = sumCategoryActual(transactions, month, "food");
  const entertainmentActual = sumCategoryActual(transactions, month, "entertainment");
  const transportActual = sumCategoryActual(transactions, month, "transport");
  const billsActual = sumCategoryActual(transactions, month, "bills");
  const homeActual = sumCategoryActual(transactions, month, "home");
  const healthActual = sumCategoryActual(transactions, month, "health");

  const foodPlanned = roundMoney(Math.max(foodActual + 500, foodActual * 1.25, 500));
  const entertainmentPlanned =
    entertainmentActual > 0
      ? roundMoney(entertainmentActual / 0.9)
      : 500;
  const transportPlanned =
    transportActual > 0 ? roundMoney(transportActual * 0.7) : 200;

  return [
    { categoryKey: "food", planned_amount: foodPlanned },
    { categoryKey: "entertainment", planned_amount: entertainmentPlanned },
    { categoryKey: "transport", planned_amount: transportPlanned },
    { categoryKey: "bills", planned_amount: roundMoney(Math.max(billsActual + 100, 400)) },
    { categoryKey: "home", planned_amount: roundMoney(Math.max(homeActual + 150, 400)) },
    { categoryKey: "health", planned_amount: roundMoney(Math.max(healthActual + 100, 300)) },
  ];
}

function materializeMonth(
  month: DemoMonthKey,
  monthStart: string,
  monthEnd: string,
  cutoffDate: string,
) {
  const templates = monthTemplates();
  const transactions: DemoDatasetTransaction[] = [];
  const transfers: DemoDatasetTransfer[] = [];

  for (const row of templates.transactions) {
    const transaction_date = dateInMonth(monthStart, row.day);
    if (transaction_date < monthStart || transaction_date > monthEnd) {
      continue;
    }
    if (month === "current" && transaction_date > cutoffDate) {
      continue;
    }
    transactions.push({
      walletKey: row.walletKey,
      categoryKey: row.categoryKey,
      amount: row.amount,
      type: row.type,
      note: row.note,
      transaction_date,
      month,
    });
  }

  for (const row of templates.transfers) {
    const transaction_date = dateInMonth(monthStart, row.day);
    if (transaction_date < monthStart || transaction_date > monthEnd) {
      continue;
    }
    if (month === "current" && transaction_date > cutoffDate) {
      continue;
    }
    transfers.push({
      fromWalletKey: row.fromWalletKey,
      toWalletKey: row.toWalletKey,
      amount: row.amount,
      note: row.note,
      transaction_date,
      month,
    });
  }

  return { transactions, transfers };
}

/**
 * Pure deterministic demo dataset relative to `referenceDate`.
 * Current-month rows are clipped to dates on or before the reference day.
 */
export function buildDemoDataset(referenceDate = new Date()): DemoDataset {
  const reference = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate(),
  );
  const cutoffDate = formatLocalDate(reference);
  const currentMonth = getMonthRange(reference, "ar", 1);
  const previousAnchor = new Date(reference.getFullYear(), reference.getMonth(), 0);
  const previousMonth = getMonthRange(previousAnchor, "ar", 1);

  const wallets: DemoDatasetWallet[] = (
    Object.keys(DEMO_WALLET_DEFS) as DemoWalletKey[]
  ).map((key) => ({ key, ...DEMO_WALLET_DEFS[key] }));

  const categories: DemoDatasetCategory[] = (
    Object.keys(DEMO_CATEGORY_DEFS) as DemoCategoryKey[]
  ).map((key) => ({ key, ...DEMO_CATEGORY_DEFS[key] }));

  const previous = materializeMonth(
    "previous",
    previousMonth.start,
    previousMonth.end,
    previousMonth.end,
  );
  const current = materializeMonth(
    "current",
    currentMonth.start,
    currentMonth.end,
    cutoffDate,
  );

  const transactions = [...previous.transactions, ...current.transactions];
  const transfers = [...previous.transfers, ...current.transfers];

  const plans: DemoDatasetPlan[] = [
    {
      month: "previous",
      plan_month: previousMonth.start,
      planned_income: 15000,
      notes: note("خطة الشهر السابق"),
      items: buildPlanItems(transactions, "previous"),
    },
    {
      month: "current",
      plan_month: currentMonth.start,
      planned_income: 15000,
      notes: note("خطة الشهر الحالي"),
      items: buildPlanItems(transactions, "current"),
    },
  ];

  const year = reference.getFullYear();
  const savingsGoals: DemoDatasetSavingsGoal[] = [
    {
      key: "emergency",
      ...buildSavingsGoalPayload(
        {
          name: "صندوق الطوارئ",
          targetAmount: "20000",
          currentAmount: "4500",
          targetDate: `${year + 1}-06-01`,
          icon: "🛟",
          color: "#0ea5e9",
          notes: note("هدف ادخار للطوارئ"),
        },
        "demo-user",
      ),
    },
    {
      key: "vacation",
      ...buildSavingsGoalPayload(
        {
          name: "إجازة صيف",
          targetAmount: "12000",
          currentAmount: "2800",
          targetDate: `${year + 1}-08-01`,
          icon: "✈️",
          color: "#f59e0b",
          notes: note("هدف إجازة"),
        },
        "demo-user",
      ),
    },
  ];

  const nextSalaryDue = dateInMonth(
    formatLocalDate(new Date(reference.getFullYear(), reference.getMonth() + 1, 1)),
    1,
  );
  const nextInternetDue = dateInMonth(
    reference.getDate() >= 7
      ? formatLocalDate(new Date(reference.getFullYear(), reference.getMonth() + 1, 1))
      : currentMonth.start,
    7,
  );

  const recurring: DemoDatasetRecurring[] = [
    {
      title: "راتب شهري",
      walletKey: "bank",
      categoryKey: "salary",
      amount: 15000,
      type: "income",
      note: note("راتب متكرر"),
      frequency: "monthly",
      start_date: dateInMonth(previousMonth.start, 1),
      next_due_date: nextSalaryDue,
    },
    {
      title: "إنترنت",
      walletKey: "bank",
      categoryKey: "bills",
      amount: 350,
      type: "expense",
      note: note("فاتورة إنترنت متكررة"),
      frequency: "monthly",
      start_date: dateInMonth(previousMonth.start, 7),
      next_due_date: nextInternetDue,
    },
  ];

  const debts: DemoDatasetDebt[] = [
    {
      name: "سلفة صديق",
      direction: "i_owe",
      principal: 1500,
      opened_on: dateInMonth(previousMonth.start, 12),
      notes: note("دين تجريبي صغير"),
    },
  ];

  return {
    referenceDate: cutoffDate,
    currency: DEMO_CURRENCY,
    currentMonth,
    previousMonth,
    wallets,
    categories,
    transactions,
    transfers,
    plans,
    savingsGoals,
    recurring,
    debts,
  };
}

/**
 * Expected wallet balances from opening + income − expense ± transfers
 * (same net rules as `calculateWalletBalance` for non-credit wallets).
 */
export function computeExpectedBalances(
  dataset: DemoDataset,
): Record<DemoWalletKey, number> {
  const balances = Object.fromEntries(
    dataset.wallets.map((wallet) => [wallet.key, Number(wallet.opening_balance)]),
  ) as Record<DemoWalletKey, number>;

  for (const tx of dataset.transactions) {
    if (tx.type === "income") {
      balances[tx.walletKey] = roundMoney(balances[tx.walletKey] + tx.amount);
    } else {
      balances[tx.walletKey] = roundMoney(balances[tx.walletKey] - tx.amount);
    }
  }

  for (const transfer of dataset.transfers) {
    balances[transfer.fromWalletKey] = roundMoney(
      balances[transfer.fromWalletKey] - transfer.amount,
    );
    balances[transfer.toWalletKey] = roundMoney(
      balances[transfer.toWalletKey] + transfer.amount,
    );
  }

  return balances;
}
