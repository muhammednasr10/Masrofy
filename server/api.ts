import { createClient } from "@supabase/supabase-js";
import { sendAdminEmail, escapeHtml, plainNotificationText } from "@/lib/admin/email";
import { isAuthorizedCron } from "@/lib/cron/auth";
import { isLocale, type Locale } from "@/i18n/config";
import { translatorForLocale } from "@/lib/i18n/locale-translator";
import { sendWebPushNotification, getVapidConfig } from "@/lib/notifications/web-push";
import { buildDueNotificationCopy } from "@/lib/notifications/due";
import { getDueRecurringTransactions } from "@/lib/recurring/schedule";
import { createAdminClient } from "@/lib/supabase/admin";
import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/supabase/env";
import { getSiteUrl } from "@/lib/supabase/site-url";
import type { RecurringTransaction } from "@/lib/types/database";
import { fetchLiveGoldPrices, type GoldPriceQuote } from "@/lib/investments/gold-price";
import {
  extractTransactionsFromImage,
  IMAGE_PARSE_MAX_BYTES,
  validateImageUpload,
  type ImageCategoryHint,
} from "@/lib/expenses/image-parse-server";
import {
  extractTransactionsFromTranscript,
  hasOpenAiKey,
  parseVoiceExpenseAudio,
  type VoiceCategoryHint,
} from "@/lib/expenses/voice-parse-server";
import { consumeAiParseQuota } from "./ai-parse-rate-limit";

const adminT = translatorForLocale("ar");

let goldPriceCache: { quote: GoldPriceQuote; expiresAt: number } | null = null;
const GOLD_PRICE_CACHE_MS = 5 * 60 * 1000;

async function handleGoldPrice() {
  try {
    const now = Date.now();

    if (goldPriceCache && goldPriceCache.expiresAt > now) {
      return Response.json({ quote: goldPriceCache.quote, cached: true });
    }

    const quote = await fetchLiveGoldPrices();
    goldPriceCache = { quote, expiresAt: now + GOLD_PRICE_CACHE_MS };
    return Response.json({ quote, cached: false });
  } catch (error) {
    const message = error instanceof Error ? error.message : "investments.errGoldPrice";
    return Response.json({ error: message }, { status: 502 });
  }
}

async function getRequestUser(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const token = header.startsWith("Bearer ") ? header.slice("Bearer ".length).trim() : "";

  if (!token) {
    return null;
  }

  const supabase = createClient(getSupabaseUrl(), getSupabaseAnonKey(), {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await supabase.auth.getUser(token);

  if (error || !data.user) {
    return null;
  }

  return { supabase, user: data.user };
}

async function handleDeleteAccount(request: Request) {
  try {
    const auth = await getRequestUser(request);

    if (!auth) {
      return Response.json({ error: "account.errLoginRequired" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { error: deleteError } = await admin.auth.admin.deleteUser(auth.user.id);

    if (deleteError) {
      return Response.json({ error: deleteError.message }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "account.errDeleteFailed";
    return Response.json({ error: message }, { status: 500 });
  }
}

async function handleAdminDeleteUser(request: Request) {
  try {
    const auth = await getRequestUser(request);

    if (!auth) {
      return Response.json({ error: "admin.errLoginRequired" }, { status: 401 });
    }

    const { data: isAdmin } = await auth.supabase.rpc("is_admin");

    if (!isAdmin) {
      return Response.json({ error: "admin.errForbidden" }, { status: 403 });
    }

    const body = (await request.json().catch(() => null)) as { userId?: string } | null;
    const userId = body?.userId?.trim() ?? "";

    if (!userId) {
      return Response.json({ error: "admin.errUserIdRequired" }, { status: 400 });
    }

    if (userId === auth.user.id) {
      return Response.json({ error: "admin.errCannotDeleteSelf" }, { status: 400 });
    }

    const admin = createAdminClient();
    const { error: deleteError } = await admin.auth.admin.deleteUser(userId);

    if (deleteError) {
      return Response.json({ error: deleteError.message }, { status: 500 });
    }

    return Response.json({ success: true });
  } catch (error) {
    const message = error instanceof Error ? error.message : "admin.errDeleteUserFailed";
    return Response.json({ error: message }, { status: 500 });
  }
}

async function handleNotifyCategorySuggestion(request: Request) {
  const auth = await getRequestUser(request);

  if (!auth) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as { categoryId?: string } | null;
  const categoryId = body?.categoryId?.trim() ?? "";

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(categoryId)) {
    return Response.json({ error: "missing_category" }, { status: 400 });
  }

  const { data: suggestion } = await auth.supabase
    .from("category_suggestions")
    .select("id, name, icon, parent_name, status")
    .eq("category_id", categoryId)
    .eq("user_id", auth.user.id)
    .eq("status", "pending")
    .maybeSingle();

  if (!suggestion) {
    return Response.json({ ok: true, skipped: true });
  }

  const rawName = plainNotificationText(String(suggestion.name ?? ""));
  const rawIcon = plainNotificationText(String(suggestion.icon ?? ""));
  const rawParent = suggestion.parent_name
    ? plainNotificationText(String(suggestion.parent_name))
    : "";
  const name = escapeHtml(rawName);
  const icon = escapeHtml(rawIcon);
  const parentLine = rawParent
    ? escapeHtml(adminT("admin.categorySuggestionParent", { parent: rawParent }))
    : adminT("admin.categorySuggestionRoot");
  const parentLineText = rawParent
    ? adminT("admin.categorySuggestionParent", { parent: rawParent })
    : adminT("admin.categorySuggestionRoot");
  const subject = plainNotificationText(
    adminT("admin.categorySuggestionSubject", { icon: rawIcon, name: rawName }),
  );
  const html = `
    <p>${escapeHtml(adminT("admin.categorySuggestionBody"))}</p>
    <p><strong>${icon} ${name}</strong> — ${parentLine}</p>
    <p>${escapeHtml(adminT("admin.categorySuggestionReview"))}: <a href="${escapeHtml(getSiteUrl())}/admin/settings">${escapeHtml(adminT("admin.settingsTitle"))}</a></p>
  `;
  const email = await sendAdminEmail(subject, html);

  try {
    const admin = createAdminClient();
    const { data: admins } = await admin.from("profiles").select("id").eq("is_admin", true);
    const adminIds = (admins ?? []).map((row) => row.id as string);

    if (adminIds.length > 0) {
      const { data: subscriptions } = await admin
        .from("push_subscriptions")
        .select("endpoint, p256dh, auth")
        .in("user_id", adminIds);

      for (const subscription of subscriptions ?? []) {
        await sendWebPushNotification(subscription, {
          title: adminT("admin.categorySuggestionTitle"),
          body: `${rawIcon} ${rawName} — ${parentLineText}`,
          url: "/admin/settings",
          tag: `category-suggestion:${suggestion.id}`,
        });
      }
    }
  } catch {
    // Admin client / push is optional.
  }

  return Response.json({ ok: true, emailed: email.sent });
}

async function handleDueNotifications(request: Request) {
  if (!isAuthorizedCron(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  if (!getVapidConfig()) {
    return Response.json({ ok: true, skipped: "vapid_not_configured", sent: 0 });
  }

  let admin;

  try {
    admin = createAdminClient();
  } catch {
    return Response.json({ ok: true, skipped: "admin_not_configured", sent: 0 });
  }

  const { data: recurringRows, error: recurringError } = await admin
    .from("recurring_transactions")
    .select("*, categories(name, icon, color), wallets(name, icon, color)")
    .eq("is_active", true);

  if (recurringError) {
    return Response.json({ error: recurringError.message }, { status: 500 });
  }

  const dueRecurrings = getDueRecurringTransactions((recurringRows ?? []) as RecurringTransaction[]);

  if (dueRecurrings.length === 0) {
    return Response.json({ ok: true, sent: 0 });
  }

  const userIds = [...new Set(dueRecurrings.map((item) => item.user_id))];
  const [{ data: subscriptions }, { data: profiles }, { data: alreadySent }] = await Promise.all([
    admin.from("push_subscriptions").select("user_id, endpoint, p256dh, auth").in("user_id", userIds),
    admin.from("profiles").select("id, locale").in("id", userIds),
    admin
      .from("due_push_log")
      .select("user_id, recurring_id, due_date")
      .in(
        "recurring_id",
        dueRecurrings.map((item) => item.id),
      ),
  ]);

  const localeByUser = new Map<string, Locale>(
    (profiles ?? []).map((row) => [String(row.id), isLocale(row.locale) ? row.locale : "ar"]),
  );
  const sentKeys = new Set(
    (alreadySent ?? []).map((row) => `${row.user_id}:${row.recurring_id}:${row.due_date}`),
  );
  const subscriptionsByUser = new Map<string, Array<{ endpoint: string; p256dh: string; auth: string }>>();

  for (const row of subscriptions ?? []) {
    const current = subscriptionsByUser.get(row.user_id) ?? [];
    current.push({ endpoint: row.endpoint, p256dh: row.p256dh, auth: row.auth });
    subscriptionsByUser.set(row.user_id, current);
  }

  let sent = 0;

  for (const recurring of dueRecurrings) {
    const logKey = `${recurring.user_id}:${recurring.id}:${recurring.next_due_date}`;

    if (sentKeys.has(logKey)) {
      continue;
    }

    const userSubscriptions = subscriptionsByUser.get(recurring.user_id) ?? [];

    if (userSubscriptions.length === 0) {
      continue;
    }

    const locale: Locale = localeByUser.get(recurring.user_id) ?? "ar";
    const copy = buildDueNotificationCopy(recurring, locale);
    let delivered = false;

    for (const subscription of userSubscriptions) {
      const result = await sendWebPushNotification(subscription, {
        title: copy.title,
        body: copy.body,
        url: copy.url,
        tag: copy.tag,
      });

      if (result.gone) {
        await admin.from("push_subscriptions").delete().eq("endpoint", subscription.endpoint);
      }

      if (result.ok) {
        delivered = true;
      }
    }

    if (delivered) {
      await admin.from("due_push_log").upsert({
        user_id: recurring.user_id,
        recurring_id: recurring.id,
        due_date: recurring.next_due_date,
      });
      sent += 1;
    }
  }

  return Response.json({ ok: true, sent, due: dueRecurrings.length });
}

function parseCategoryHints(raw: FormDataEntryValue | null): VoiceCategoryHint[] | { error: string } {
  if (typeof raw !== "string" || !raw.trim()) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      return { error: "expenses.errCategoriesInvalid" };
    }

    return parsed.filter(
      (item): item is VoiceCategoryHint =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as VoiceCategoryHint).id === "string" &&
        typeof (item as VoiceCategoryHint).name === "string",
    );
  } catch {
    return { error: "expenses.errCategoriesInvalid" };
  }
}

async function handleParseVoiceExpense(request: Request) {
  try {
    const auth = await getRequestUser(request);

    if (!auth) {
      return Response.json({ error: "expenses.errLoginRequired" }, { status: 401 });
    }

    if (!hasOpenAiKey()) {
      return Response.json({ error: "expenses.errVoiceDisabled" }, { status: 503 });
    }

    const quota = await consumeAiParseQuota(auth.user.id, "voice");
    if (!quota.allowed) {
      return Response.json(
        { error: quota.message },
        {
          status: 429,
          headers: { "Retry-After": String(quota.retryAfterSec) },
        },
      );
    }

    const form = await request.formData();
    const transcriptEntry = form.get("transcript");
    const audioEntry = form.get("audio");

    if (typeof transcriptEntry === "string" && transcriptEntry.trim()) {
      const categoriesOrError = parseCategoryHints(form.get("categories"));
      if ("error" in categoriesOrError) {
        return Response.json({ error: categoriesOrError.error }, { status: 400 });
      }

      const transcript = transcriptEntry.trim().slice(0, 4000);
      const transactions = await extractTransactionsFromTranscript(transcript, categoriesOrError);
      return Response.json({ transcript, transactions });
    }

    if (typeof audioEntry === "string" || !audioEntry || typeof audioEntry.arrayBuffer !== "function") {
      return Response.json({ error: "expenses.errAudioRequired" }, { status: 400 });
    }

    const audioBlob = audioEntry as Blob;
    const size = Number(audioBlob.size) || 0;

    if (size <= 0) {
      return Response.json({ error: "expenses.errAudioEmpty" }, { status: 400 });
    }

    if (size > 4 * 1024 * 1024) {
      return Response.json({ error: "expenses.errAudioTooLarge" }, { status: 413 });
    }

    const categoriesOrError = parseCategoryHints(form.get("categories"));
    if ("error" in categoriesOrError) {
      return Response.json({ error: categoriesOrError.error }, { status: 400 });
    }
    const categories = categoriesOrError;

    const filename =
      "name" in audioBlob && typeof (audioBlob as File).name === "string" && (audioBlob as File).name
        ? (audioBlob as File).name
        : "voice.webm";

    // Rebuild a File so OpenAI multipart always gets a named binary part.
    const bytes = await audioBlob.arrayBuffer();
    const audioFile = new File([bytes], filename, {
      type: audioBlob.type || "audio/webm",
    });

    const result = await parseVoiceExpenseAudio({
      audio: audioFile,
      filename,
      categories,
    });

    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "expenses.errVoiceParse";
    return Response.json({ error: message }, { status: 500 });
  }
}

async function handleParseImageExpense(request: Request) {
  try {
    const auth = await getRequestUser(request);

    if (!auth) {
      return Response.json({ error: "expenses.errLoginRequired" }, { status: 401 });
    }

    if (!hasOpenAiKey()) {
      return Response.json({ error: "expenses.errImageDisabled" }, { status: 503 });
    }

    const quota = await consumeAiParseQuota(auth.user.id, "image");
    if (!quota.allowed) {
      return Response.json(
        { error: quota.message },
        {
          status: 429,
          headers: { "Retry-After": String(quota.retryAfterSec) },
        },
      );
    }

    const form = await request.formData();
    const imageEntry = form.get("image");

    if (typeof imageEntry === "string" || !imageEntry || typeof imageEntry.arrayBuffer !== "function") {
      return Response.json({ error: "expenses.errImageRequired" }, { status: 400 });
    }

    const imageBlob = imageEntry as Blob;
    const mimeType = (imageBlob.type || "application/octet-stream").toLowerCase();
    const size = Number(imageBlob.size) || 0;
    const validationError = validateImageUpload({ type: mimeType, size });

    if (validationError) {
      const status = size > IMAGE_PARSE_MAX_BYTES ? 413 : 400;
      return Response.json({ error: validationError }, { status });
    }

    const categoriesOrError = parseCategoryHints(form.get("categories"));
    if ("error" in categoriesOrError) {
      return Response.json({ error: categoriesOrError.error }, { status: 400 });
    }
    const categories = categoriesOrError as ImageCategoryHint[];

    const bytes = await imageBlob.arrayBuffer();
    // Do not log image content. Bytes are used for the OpenAI request only and discarded after.
    const result = await extractTransactionsFromImage({
      bytes,
      mimeType,
      categories,
    });

    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "expenses.errImageParse";
    return Response.json({ error: message }, { status: 500 });
  }
}

export async function handleApiRequest(request: Request) {
  const { pathname } = new URL(request.url);

  if (pathname === "/api/account/delete" && request.method === "DELETE") {
    return handleDeleteAccount(request);
  }

  if (pathname === "/api/admin/notify-category-suggestion" && request.method === "POST") {
    return handleNotifyCategorySuggestion(request);
  }

  if (pathname === "/api/admin/delete-user" && request.method === "DELETE") {
    return handleAdminDeleteUser(request);
  }

  if (pathname === "/api/cron/due-notifications" && request.method === "GET") {
    return handleDueNotifications(request);
  }

  if (pathname === "/api/gold-price" && request.method === "GET") {
    return handleGoldPrice();
  }

  if (pathname === "/api/expenses/parse-voice" && request.method === "POST") {
    return handleParseVoiceExpense(request);
  }

  if (pathname === "/api/expenses/parse-image" && request.method === "POST") {
    return handleParseImageExpense(request);
  }

  return Response.json({ error: "not_found" }, { status: 404 });
}
