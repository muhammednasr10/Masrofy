import type { SupabaseClient } from "@supabase/supabase-js";
import { getMonthStartFromPlanMonthKey, getYearMonthKeys } from "@/lib/calendar";
import {
  buildAnnualTemplatePayloadItems,
  buildMonthlyPlanPayloadItems,
} from "@/lib/plan/annual";
import { isDateKey, isHorizonCadence, lineSpanReady, type HorizonLineDraft } from "@/lib/plan/horizon";
import { parseExpectedDay } from "@/lib/plan/expected-day";
import { requireAuthenticatedUser } from "@/lib/supabase/auth";
import type {
  AnnualPlanTemplate,
  AnnualPlanTemplateItem,
  Category,
  HorizonPlan,
  HorizonPlanItem,
  MonthlyPlan,
} from "@/lib/types/database";

export function parsePlannedIncome(value: string) {
  const parsed = Number(value || 0);
  return Number.isNaN(parsed) || parsed < 0 ? null : parsed;
}

export async function persistMonthlyPlan(
  supabase: SupabaseClient,
  categories: Category[],
  monthStart: string,
  incomeValue: string,
  notesValue: string,
  plans: Record<string, string>,
  baselineByCategory?: Map<string, number>,
) {
  const user = await requireAuthenticatedUser(supabase);
  const parsedIncome = parsePlannedIncome(incomeValue);

  if (parsedIncome === null) {
    throw new Error("أدخل دخلًا مخططًا صحيحًا.");
  }

  const { data: savedPlan, error: planError } = await supabase
    .from("monthly_plans")
    .upsert(
      {
        user_id: user.id,
        plan_month: monthStart,
        planned_income: parsedIncome,
        notes: notesValue.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,plan_month" },
    )
    .select("*")
    .single();

  if (planError || !savedPlan) {
    throw new Error(planError?.message ?? "تعذر حفظ الخطة.");
  }

  const nextItems = buildMonthlyPlanPayloadItems(
    categories,
    plans,
    user.id,
    savedPlan.id,
    baselineByCategory,
  );

  const { error: deleteError } = await supabase
    .from("plan_items")
    .delete()
    .eq("plan_id", savedPlan.id);

  if (deleteError) {
    throw new Error(deleteError.message);
  }

  if (nextItems.length > 0) {
    const { error: insertError } = await supabase.from("plan_items").insert(nextItems);

    if (insertError) {
      throw new Error(insertError.message);
    }
  }

  return savedPlan as MonthlyPlan;
}

export async function persistAnnualTemplate(
  supabase: SupabaseClient,
  categories: Category[],
  planYear: number,
  annualPlannedIncome: string,
  annualNotes: string,
  annualCategoryPlans: Record<string, string>,
) {
  const user = await requireAuthenticatedUser(supabase);
  const parsedIncome = parsePlannedIncome(annualPlannedIncome);

  if (parsedIncome === null) {
    throw new Error("أدخل دخلًا افتراضيًا صحيحًا.");
  }

  const { data: savedTemplate, error: templateError } = await supabase
    .from("annual_plan_templates")
    .upsert(
      {
        user_id: user.id,
        plan_year: planYear,
        planned_income: parsedIncome,
        notes: annualNotes.trim() || null,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,plan_year" },
    )
    .select("*")
    .single();

  if (templateError || !savedTemplate) {
    throw new Error(templateError?.message ?? "تعذر حفظ القالب.");
  }

  const nextItems = buildAnnualTemplatePayloadItems(
    categories,
    annualCategoryPlans,
    user.id,
    savedTemplate.id,
  );

  const { error: deleteError } = await supabase
    .from("annual_plan_template_items")
    .delete()
    .eq("template_id", savedTemplate.id);

  if (deleteError) {
    throw new Error(deleteError.message);
  }

  let annualTemplateItems: AnnualPlanTemplateItem[] = [];

  if (nextItems.length > 0) {
    const { data: insertedItems, error: insertError } = await supabase
      .from("annual_plan_template_items")
      .insert(nextItems)
      .select("*");

    if (insertError) {
      throw new Error(insertError.message);
    }

    annualTemplateItems = (insertedItems ?? []) as AnnualPlanTemplateItem[];
  }

  return {
    template: savedTemplate as AnnualPlanTemplate,
    items: annualTemplateItems,
  };
}

export async function applyAnnualTemplateToYear(
  supabase: SupabaseClient,
  categories: Category[],
  planYear: number,
  annualPlannedIncome: string,
  annualNotes: string,
  annualCategoryPlans: Record<string, string>,
  monthStartDay: unknown = 1,
) {
  await persistAnnualTemplate(
    supabase,
    categories,
    planYear,
    annualPlannedIncome,
    annualNotes,
    annualCategoryPlans,
  );

  for (const monthKey of getYearMonthKeys(planYear)) {
    await persistMonthlyPlan(
      supabase,
      categories,
      getMonthStartFromPlanMonthKey(monthKey, monthStartDay),
      annualPlannedIncome,
      annualNotes,
      annualCategoryPlans,
    );
  }
}

export async function persistHorizonPlan(
  supabase: SupabaseClient,
  categories: Category[],
  lines: Record<string, HorizonLineDraft>,
) {
  const user = await requireAuthenticatedUser(supabase);

  const nextItems = categories.flatMap((category, index) => {
    const line = lines[category.id];
    const amount = Number(line?.amount || 0);

    // Rollup parents are still saved (amount = children sum + optional manual dates)
    // so the UI can restore them; totals skip them separately.
    if (amount <= 0) {
      return [];
    }

    if (!line || !lineSpanReady(line.startDate, line.endDate)) {
      throw new Error(`حدّد يوم بداية لفئة ${category.name}، ولو فيها نهاية تبقى بعد البداية.`);
    }

    const expectedDay = parseExpectedDay(line.expectedDay);

    return [
      {
        user_id: user.id,
        plan_id: "",
        category_id: category.id,
        planned_amount: amount,
        cadence: isHorizonCadence(line.cadence) ? line.cadence : "monthly",
        certainty: line.certainty === "contingent" ? "contingent" : "confirmed",
        start_date: line.startDate,
        end_date: isDateKey(line.endDate) ? line.endDate : null,
        ...(expectedDay != null ? { expected_day: expectedDay } : {}),
        ...(line.walletId ? { wallet_id: line.walletId } : {}),
        sort_order: index + 1,
      },
    ];
  });

  const { data: savedPlan, error: planError } = await supabase
    .from("horizon_plans")
    .upsert(
      {
        user_id: user.id,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    )
    .select("*")
    .single();

  if (planError || !savedPlan) {
    const missingTable = planError?.code === "42P01" || planError?.message?.includes("horizon_plans");
    throw new Error(
      missingTable
        ? "جداول وضع الخطة لسه مش موجودة. طبّق ملفات الهجرة 030 و 033 و 035 من مجلد supabase/migrations ثم احفظ تاني."
        : (planError?.message ?? "تعذر حفظ وضع الخطة."),
    );
  }

  const rows = nextItems.map((item) => ({ ...item, plan_id: savedPlan.id }));
  let items: HorizonPlanItem[] = [];

  if (rows.length > 0) {
    const { data: insertedItems, error: insertError } = await supabase
      .from("horizon_plan_items")
      .upsert(rows, { onConflict: "plan_id,category_id" })
      .select("*");

    if (insertError) {
      const missingDay = insertError.message.includes("expected_day");
      const missingWallet = insertError.message.includes("wallet_id");
      const endStillRequired =
        insertError.message.includes("end_date") && insertError.message.includes("null");
      throw new Error(
        missingDay
          ? "عمود اليوم المتوقع لسه مش موجود. نفّذ ملف 035_plan_expected_day.sql في محرر SQL ثم احفظ تاني."
          : missingWallet
            ? "عمود المحفظة لسه مش موجود. نفّذ ملف 037_horizon_item_wallet.sql في محرر SQL ثم احفظ تاني."
            : endStillRequired
              ? "النهاية لسه إجبارية في قاعدة البيانات. نفّذ ملف 036_horizon_open_end.sql في محرر SQL ثم احفظ تاني."
              : insertError.message,
      );
    }

    items = (insertedItems ?? []) as HorizonPlanItem[];

    const keptCategoryIds = new Set(rows.map((row) => row.category_id));
    const { data: existingRows, error: existingError } = await supabase
      .from("horizon_plan_items")
      .select("id, category_id")
      .eq("plan_id", savedPlan.id);

    if (existingError) {
      throw new Error(existingError.message);
    }

    const staleIds = (existingRows ?? [])
      .filter((row) => !keptCategoryIds.has(row.category_id))
      .map((row) => row.id);

    if (staleIds.length > 0) {
      const { error: deleteError } = await supabase.from("horizon_plan_items").delete().in("id", staleIds);

      if (deleteError) {
        throw new Error(deleteError.message);
      }
    }
  }

  return {
    plan: savedPlan as HorizonPlan,
    items,
  };
}
