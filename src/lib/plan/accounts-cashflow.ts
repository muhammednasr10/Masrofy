import { roundMoney } from "@/lib/plan/overview-sandbox";

export type AccountsCashflowInput = {
  label: string;
  start: string;
  end: string;
  income: number;
  expense: number;
};

export type AccountsCashflowTotals = {
  opening: number;
  income: number;
  expense: number;
  net: number;
  closing: number;
  /** العجز داخل الشهر لو المصروف أكبر من الدخل */
  periodDeficit: number;
  /** كام محتاج تضيف عشان الرصيد آخر الشهر مايبقاش بالسالب */
  fundingNeed: number;
  /** صافي الشهور من أول المدى لحد الشهر ده */
  cumulativeNet: number;
};

export type AccountsCashflowRow = AccountsCashflowInput & AccountsCashflowTotals;

export type AccountsCashflowComparisonRow = {
  label: string;
  start: string;
  end: string;
  plan: AccountsCashflowTotals;
  /** null لو الشهر لسه مجاش أو مفيش معاملات */
  actual: AccountsCashflowTotals | null;
};

export type AccountsActualPeriod = {
  start: string;
  income: number;
  expense: number;
};

function buildPeriodTotals(
  opening: number,
  income: number,
  expense: number,
  previousCumulativeNet: number,
): AccountsCashflowTotals {
  const safeIncome = roundMoney(income);
  const safeExpense = roundMoney(expense);
  const net = roundMoney(safeIncome - safeExpense);
  const closing = roundMoney(opening + net);

  return {
    opening: roundMoney(opening),
    income: safeIncome,
    expense: safeExpense,
    net,
    closing,
    periodDeficit: roundMoney(Math.max(0, -net)),
    fundingNeed: roundMoney(Math.max(0, -closing)),
    cumulativeNet: roundMoney(previousCumulativeNet + net),
  };
}

export function buildAccountsCashflowRows(
  periods: AccountsCashflowInput[],
  openingBalance: number,
): AccountsCashflowRow[] {
  let opening = roundMoney(openingBalance);
  let cumulativeNet = 0;

  return periods.map((period) => {
    const totals = buildPeriodTotals(opening, period.income, period.expense, cumulativeNet);
    cumulativeNet = totals.cumulativeNet;
    opening = totals.closing;

    return {
      ...period,
      income: totals.income,
      expense: totals.expense,
      ...totals,
    };
  });
}

/** لو المدى بيبدأ بعد شهر الرصيد الحالي، لفّص الرصيد قدّام بالفترات المتخطّاة. */
export function projectOpeningThroughPeriods(
  periodsBeforeRange: AccountsCashflowInput[],
  openingBalance: number,
) {
  return buildAccountsCashflowRows(periodsBeforeRange, openingBalance).at(-1)?.closing ??
    roundMoney(openingBalance);
}

/**
 * صف لكل شهر: أرقام الخطة + أرقام الواقع مع صافي تراكمي لكل مسار.
 * بعد أول شهر فيه واقع حقيقي، باقي الشهور بتتكمّل مؤقتًا بنفس دخل/مصروف الخطة
 * انطلاقًا من رصيد الواقع السابق.
 */
export function buildAccountsCashflowComparison(
  planPeriods: AccountsCashflowInput[],
  openingBalance: number,
  actualPeriods: AccountsActualPeriod[],
): AccountsCashflowComparisonRow[] {
  const actualByStart = new Map(
    actualPeriods.map((period) => [period.start, period] as const),
  );

  let planOpening = roundMoney(openingBalance);
  let planCumulativeNet = 0;
  let actualOpening = roundMoney(openingBalance);
  let actualCumulativeNet = 0;
  let hasStartedActualTrack = false;

  return planPeriods.map((period) => {
    const plan = buildPeriodTotals(
      planOpening,
      period.income,
      period.expense,
      planCumulativeNet,
    );
    planOpening = plan.closing;
    planCumulativeNet = plan.cumulativeNet;

    const actualInput = actualByStart.get(period.start);
    let actual: AccountsCashflowTotals | null = null;

    if (actualInput) {
      actual = buildPeriodTotals(
        actualOpening,
        actualInput.income,
        actualInput.expense,
        actualCumulativeNet,
      );
      hasStartedActualTrack = true;
      actualOpening = actual.closing;
      actualCumulativeNet = actual.cumulativeNet;
    } else if (hasStartedActualTrack) {
      actual = buildPeriodTotals(
        actualOpening,
        period.income,
        period.expense,
        actualCumulativeNet,
      );
      actualOpening = actual.closing;
      actualCumulativeNet = actual.cumulativeNet;
    }

    return {
      label: period.label,
      start: period.start,
      end: period.end,
      plan: {
        ...plan,
        income: plan.income,
        expense: plan.expense,
      },
      actual,
    };
  });
}
