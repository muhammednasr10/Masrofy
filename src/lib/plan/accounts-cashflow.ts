import { roundMoney } from "@/lib/plan/overview-sandbox";

export type AccountsCashflowInput = {
  label: string;
  start: string;
  end: string;
  income: number;
  expense: number;
};

export type AccountsCashflowRow = AccountsCashflowInput & {
  opening: number;
  net: number;
  closing: number;
  /** العجز داخل الشهر لو المصروف أكبر من الدخل */
  periodDeficit: number;
  /** كام محتاج تضيف عشان الرصيد آخر الشهر مايبقاش بالسالب */
  fundingNeed: number;
};

export function buildAccountsCashflowRows(
  periods: AccountsCashflowInput[],
  openingBalance: number,
): AccountsCashflowRow[] {
  let opening = roundMoney(openingBalance);

  return periods.map((period) => {
    const income = roundMoney(period.income);
    const expense = roundMoney(period.expense);
    const net = roundMoney(income - expense);
    const closing = roundMoney(opening + net);
    const periodDeficit = roundMoney(Math.max(0, -net));
    const fundingNeed = roundMoney(Math.max(0, -closing));
    const row: AccountsCashflowRow = {
      ...period,
      income,
      expense,
      opening,
      net,
      closing,
      periodDeficit,
      fundingNeed,
    };

    opening = closing;
    return row;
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
