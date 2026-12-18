import {
  collectDuePlanLines,
  formatDateKey,
  readPlanDueAnswers,
  writePlanDueAnswer,
  type DuePlanLine,
} from "@/lib/plan/expected-day";
import { horizonLinesFromItems } from "@/lib/plan/horizon-lines";
import { translatorForLocale } from "@/lib/i18n/locale-translator";
import { createClient } from "@/lib/supabase/client";
import type { Category, HorizonPlanItem } from "@/lib/types/database";

const LEGACY_NOTIFIED_KEY = "masrofy-plan-due-notified";

function notifiedStorageKey(userId: string) {
  return `${LEGACY_NOTIFIED_KEY}:${userId}`;
}

export async function loadDuePlanLines(): Promise<DuePlanLine[]> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return [];
  }

  const { data: plan } = await supabase.from("horizon_plans").select("id").maybeSingle();

  if (!plan?.id) {
    return [];
  }

  const [{ data: items, error: itemsError }, { data: categories, error: categoriesError }] =
    await Promise.all([
      supabase.from("horizon_plan_items").select("*").eq("plan_id", plan.id),
      supabase.from("categories").select("*"),
    ]);

  if (itemsError || categoriesError || !items || !categories) {
    return [];
  }

  const today = new Date();
  const typedCategories = categories as Category[];
  const lines = horizonLinesFromItems(
    typedCategories,
    items as HorizonPlanItem[],
    formatDateKey(today),
  );
  let due = collectDuePlanLines(
    typedCategories,
    lines,
    today,
    readPlanDueAnswers(user.id),
  );

  if (due.length === 0) {
    return [];
  }

  const { data: existing } = await supabase
    .from("transactions")
    .select("category_id, transaction_date, type, amount")
    .in(
      "category_id",
      due.map((line) => line.categoryId),
    )
    .in(
      "transaction_date",
      [...new Set(due.map((line) => line.dueDate))],
    );

  const recorded = new Set(
    (existing ?? []).map(
      (row) =>
        `${row.type}:${row.category_id}:${String(row.transaction_date).slice(0, 10)}:${Number(row.amount)}`,
    ),
  );

  due = due.filter((line) => {
    const key = `${line.flow}:${line.categoryId}:${line.dueDate}:${Number(line.amount)}`;
    if (!recorded.has(key)) {
      return true;
    }

    writePlanDueAnswer(line.answerId, "yes", user.id);
    return false;
  });

  return due;
}

export function buildPlanDueNotificationCopy(lines: DuePlanLine[], isArabic: boolean) {
  const t = translatorForLocale(isArabic ? "ar" : "en");
  return {
    title: t("plan.dueNotifyTitle"),
    body:
      lines.length === 1
        ? t("plan.dueNotifySingle", { name: lines[0]!.name })
        : t("plan.dueNotifyMulti", { count: String(lines.length) }),
  };
}

export async function notifyDuePlanLines(
  lines: DuePlanLine[],
  isArabic: boolean,
  userId?: string | null,
) {
  if (lines.length === 0 || !("Notification" in window) || Notification.permission !== "granted") {
    return;
  }

  const today = formatDateKey(new Date());
  const key = userId ? notifiedStorageKey(userId) : LEGACY_NOTIFIED_KEY;

  if (localStorage.getItem(key) === today) {
    return;
  }

  if (
    userId &&
    !localStorage.getItem(key) &&
    localStorage.getItem(LEGACY_NOTIFIED_KEY) === today
  ) {
    localStorage.setItem(key, today);
    localStorage.removeItem(LEGACY_NOTIFIED_KEY);
    return;
  }

  const copy = buildPlanDueNotificationCopy(lines, isArabic);
  const options: NotificationOptions = {
    body: copy.body,
    tag: `plan-due:${today}`,
    icon: "/icons/icon-192.png",
    data: { url: "/dashboard" },
  };
  const registration =
    "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;

  if (registration) {
    await registration.showNotification(copy.title, options);
  } else {
    new Notification(copy.title, options);
  }

  localStorage.setItem(key, today);
  if (userId) {
    localStorage.removeItem(LEGACY_NOTIFIED_KEY);
  }
}
