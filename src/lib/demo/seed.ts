import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  DEMO_ACCOUNT_MARKER,
  DEMO_CURRENCY,
  DEMO_FULL_NAME,
  KNOWN_PRODUCTION_SUPABASE_HOST,
} from "@/lib/demo/constants";
import { assertDemoBalancesConsistent } from "@/lib/demo/balances";
import {
  buildDemoDataset,
  computeExpectedBalances,
  type DemoDataset,
} from "@/lib/demo/dataset";
import type {
  Category,
  Profile,
  Transaction,
  Wallet,
} from "@/lib/types/database";
import { calculateWalletBalance } from "@/lib/wallets/balance";
import { executeWalletTransfer } from "@/lib/wallets/transfer-service";

export type SeedDemoAccountOptions = {
  url: string;
  anonKey: string;
  serviceRoleKey: string;
  email: string;
  password: string;
  referenceDate?: Date;
  allowProduction?: boolean;
};

export type SeedDemoAccountResult = {
  userId: string;
  email: string;
  walletBalances: Record<string, number>;
  expectedBalances: Record<string, number>;
  transactionCount: number;
  transferCount: number;
  categoryCount: number;
  planCount: number;
  savingsGoalCount: number;
  recurringCount: number;
  debtCount: number;
};

type AdminClient = SupabaseClient;
type UserClient = SupabaseClient;

function requireEnvValue(value: string | undefined, name: string) {
  if (!value?.trim()) {
    throw new Error(`Missing required value: ${name}`);
  }
  return value.trim();
}

export function assertSafeDemoTarget(url: string, allowProduction = false) {
  let host: string;

  try {
    host = new URL(url).host;
  } catch {
    throw new Error(`Invalid Supabase URL: ${url}`);
  }

  if (host === KNOWN_PRODUCTION_SUPABASE_HOST && !allowProduction) {
    throw new Error(
      `Refusing to seed known production Supabase host (${KNOWN_PRODUCTION_SUPABASE_HOST}). ` +
        `Set DEMO_ALLOW_PRODUCTION=1 to override.`,
    );
  }
}

export async function ensureDemoUser(
  admin: AdminClient,
  email: string,
  password: string,
) {
  const normalizedEmail = email.trim().toLowerCase();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: normalizedEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: DEMO_FULL_NAME },
  });

  if (!createError && created.user) {
    return created.user;
  }

  const message = createError?.message?.toLowerCase() ?? "";
  const alreadyExists =
    message.includes("already") ||
    message.includes("registered") ||
    createError?.status === 422;

  if (!alreadyExists) {
    throw new Error(createError?.message ?? "Failed to create demo user");
  }

  const existing = await findUserByEmail(admin, normalizedEmail);

  if (!existing) {
    throw new Error(`Demo user exists but could not be loaded for ${normalizedEmail}`);
  }

  const { data: updated, error: updateError } = await admin.auth.admin.updateUserById(
    existing.id,
    {
      password,
      email_confirm: true,
      user_metadata: { full_name: DEMO_FULL_NAME },
    },
  );

  if (updateError || !updated.user) {
    throw new Error(updateError?.message ?? "Failed to update demo user");
  }

  return updated.user;
}

async function findUserByEmail(admin: AdminClient, email: string) {
  const normalized = email.trim().toLowerCase();
  let page = 1;
  const perPage = 200;

  for (;;) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage });

    if (error) {
      throw new Error(error.message);
    }

    const match = data.users.find((user) => user.email?.toLowerCase() === normalized);

    if (match) {
      return match;
    }

    if (data.users.length < perPage) {
      return null;
    }

    page += 1;

    if (page > 50) {
      return null;
    }
  }
}

export function assertDemoIsolation(
  profile: Pick<Profile, "full_name" | "subscription_note"> | null | undefined,
) {
  const note = profile?.subscription_note ?? "";
  const fullName = profile?.full_name ?? "";
  const isolated =
    note.includes(DEMO_ACCOUNT_MARKER) || fullName === DEMO_FULL_NAME;

  if (!isolated) {
    throw new Error(
      "Refusing to wipe: profile is not marked as the Masrofy demo account. " +
        `Expected subscription_note to include ${DEMO_ACCOUNT_MARKER} or full_name "${DEMO_FULL_NAME}".`,
    );
  }
}

async function deleteForUser(
  admin: AdminClient,
  table: string,
  userId: string,
) {
  const { error } = await admin.from(table).delete().eq("user_id", userId);

  if (error) {
    throw new Error(`Failed deleting ${table}: ${error.message}`);
  }
}

export async function wipeDemoUserData(admin: AdminClient, userId: string) {
  await deleteForUser(admin, "debt_payments", userId);
  await deleteForUser(admin, "debts", userId);
  await deleteForUser(admin, "transactions", userId);
  await deleteForUser(admin, "internal_wallet_transfers", userId);
  await deleteForUser(admin, "recurring_transactions", userId);
  await deleteForUser(admin, "plan_items", userId);
  await deleteForUser(admin, "monthly_plans", userId);
  await deleteForUser(admin, "savings_goals", userId);
  await deleteForUser(admin, "wallet_reconciliations", userId);

  const { error: profileClearError } = await admin
    .from("profiles")
    .update({ default_wallet_id: null })
    .eq("id", userId);

  if (profileClearError) {
    throw new Error(`Failed clearing default_wallet_id: ${profileClearError.message}`);
  }

  await deleteForUser(admin, "wallets", userId);
  await deleteForUser(admin, "categories", userId);
}

async function markDemoProfile(admin: AdminClient, userId: string, email: string) {
  const { error } = await admin
    .from("profiles")
    .upsert(
      {
        id: userId,
        email,
        full_name: DEMO_FULL_NAME,
        currency: DEMO_CURRENCY,
        onboarding_completed: true,
        subscription_status: "active",
        subscription_note: `${DEMO_ACCOUNT_MARKER} seeded demo account`,
        locale: "ar",
      },
      { onConflict: "id" },
    );

  if (error) {
    throw new Error(`Failed marking demo profile: ${error.message}`);
  }
}

async function loadProfile(admin: AdminClient, userId: string) {
  const { data, error } = await admin
    .from("profiles")
    .select("id, full_name, subscription_note")
    .eq("id", userId)
    .maybeSingle();

  if (error) {
    throw new Error(`Failed loading profile: ${error.message}`);
  }

  return data as Pick<Profile, "id" | "full_name" | "subscription_note"> | null;
}

async function insertWallets(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
) {
  const rows = dataset.wallets.map((wallet) => ({
    user_id: userId,
    name: wallet.name,
    wallet_type: wallet.wallet_type,
    icon: wallet.icon,
    color: wallet.color,
    opening_balance: wallet.opening_balance,
    is_default: wallet.is_default,
    sort_order: wallet.sort_order,
  }));

  const { data, error } = await admin.from("wallets").insert(rows).select("*");

  if (error || !data) {
    throw new Error(error?.message ?? "Failed inserting wallets");
  }

  const byKey = new Map<string, Wallet>();

  for (const wallet of dataset.wallets) {
    const inserted = (data as Wallet[]).find((row) => row.name === wallet.name);
    if (!inserted) {
      throw new Error(`Missing inserted wallet: ${wallet.name}`);
    }
    byKey.set(wallet.key, inserted);
  }

  const defaultWallet = byKey.get("bank");

  if (defaultWallet) {
    const { error: defaultError } = await admin
      .from("profiles")
      .update({ default_wallet_id: defaultWallet.id })
      .eq("id", userId);

    if (defaultError) {
      throw new Error(defaultError.message);
    }
  }

  return byKey;
}

async function insertCategories(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
) {
  const rows = dataset.categories.map((category) => ({
    user_id: userId,
    name: category.name,
    icon: category.icon,
    color: category.color,
    flow: category.flow,
    sort_order: category.sort_order,
    parent_category_id: null,
  }));

  const { data, error } = await admin.from("categories").insert(rows).select("*");

  if (error || !data) {
    throw new Error(error?.message ?? "Failed inserting categories");
  }

  const byKey = new Map<string, Category>();

  for (const category of dataset.categories) {
    const inserted = (data as Category[]).find((row) => row.name === category.name);
    if (!inserted) {
      throw new Error(`Missing inserted category: ${category.name}`);
    }
    byKey.set(category.key, inserted);
  }

  return byKey;
}

async function insertTransactions(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
  wallets: Map<string, Wallet>,
  categories: Map<string, Category>,
) {
  if (dataset.transactions.length === 0) {
    return [] as Transaction[];
  }

  const rows = dataset.transactions.map((tx) => {
    const wallet = wallets.get(tx.walletKey);
    const category = categories.get(tx.categoryKey);

    if (!wallet || !category) {
      throw new Error(`Missing wallet/category for transaction ${tx.note}`);
    }

    return {
      user_id: userId,
      wallet_id: wallet.id,
      category_id: category.id,
      amount: tx.amount,
      type: tx.type,
      note: tx.note,
      transaction_date: tx.transaction_date,
    };
  });

  const { data, error } = await admin.from("transactions").insert(rows).select("*");

  if (error || !data) {
    throw new Error(error?.message ?? "Failed inserting transactions");
  }

  return data as Transaction[];
}

async function executeTransfers(
  userClient: UserClient,
  dataset: DemoDataset,
  wallets: Map<string, Wallet>,
) {
  for (const transfer of dataset.transfers) {
    const fromWallet = wallets.get(transfer.fromWalletKey);
    const toWallet = wallets.get(transfer.toWalletKey);

    if (!fromWallet || !toWallet) {
      throw new Error(`Missing wallets for transfer ${transfer.note}`);
    }

    await executeWalletTransfer(userClient, {
      fromWalletId: fromWallet.id,
      toWalletId: toWallet.id,
      amount: String(transfer.amount),
      note: transfer.note,
      transactionDate: transfer.transaction_date,
    });
  }
}

async function insertPlans(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
  categories: Map<string, Category>,
) {
  for (const plan of dataset.plans) {
    const { data: planRow, error: planError } = await admin
      .from("monthly_plans")
      .insert({
        user_id: userId,
        plan_month: plan.plan_month,
        planned_income: plan.planned_income,
        notes: plan.notes,
      })
      .select("*")
      .single();

    if (planError || !planRow) {
      throw new Error(planError?.message ?? "Failed inserting monthly plan");
    }

    const items = plan.items.map((item, index) => {
      const category = categories.get(item.categoryKey);
      if (!category) {
        throw new Error(`Missing category for plan item ${item.categoryKey}`);
      }

      return {
        user_id: userId,
        plan_id: planRow.id,
        category_id: category.id,
        planned_amount: item.planned_amount,
        sort_order: index,
      };
    });

    if (items.length > 0) {
      const { error: itemsError } = await admin.from("plan_items").insert(items);
      if (itemsError) {
        throw new Error(itemsError.message);
      }
    }
  }
}

async function insertSavingsGoals(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
) {
  const rows = dataset.savingsGoals.map((goal, index) => ({
    user_id: userId,
    name: goal.name,
    target_amount: goal.target_amount,
    current_amount: goal.current_amount,
    target_date: goal.target_date,
    icon: goal.icon,
    color: goal.color,
    notes: goal.notes,
    is_completed: goal.is_completed,
    sort_order: index,
  }));

  if (rows.length === 0) {
    return;
  }

  const { error } = await admin.from("savings_goals").insert(rows);
  if (error) {
    throw new Error(error.message);
  }
}

async function insertRecurring(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
  wallets: Map<string, Wallet>,
  categories: Map<string, Category>,
) {
  const rows = dataset.recurring.map((item) => {
    const wallet = wallets.get(item.walletKey);
    if (!wallet) {
      throw new Error(`Missing wallet for recurring ${item.title}`);
    }

    const category = item.categoryKey ? categories.get(item.categoryKey) : null;

    return {
      user_id: userId,
      title: item.title,
      wallet_id: wallet.id,
      category_id: category?.id ?? null,
      amount: item.amount,
      type: item.type,
      note: item.note,
      frequency: item.frequency,
      start_date: item.start_date,
      next_due_date: item.next_due_date,
      is_active: true,
    };
  });

  if (rows.length === 0) {
    return;
  }

  const { error } = await admin.from("recurring_transactions").insert(rows);
  if (error) {
    throw new Error(error.message);
  }
}

async function insertDebts(
  admin: AdminClient,
  userId: string,
  dataset: DemoDataset,
) {
  if (dataset.debts.length === 0) {
    return;
  }

  const rows = dataset.debts.map((debt) => ({
    user_id: userId,
    name: debt.name,
    direction: debt.direction,
    principal: debt.principal,
    opened_on: debt.opened_on,
    notes: debt.notes,
  }));

  const { error } = await admin.from("debts").insert(rows);
  if (error) {
    throw new Error(error.message);
  }
}

export async function seedDemoAccount(
  options: SeedDemoAccountOptions,
): Promise<SeedDemoAccountResult> {
  const url = requireEnvValue(options.url, "NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = requireEnvValue(options.anonKey, "NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const serviceRoleKey = requireEnvValue(
    options.serviceRoleKey,
    "SUPABASE_SERVICE_ROLE_KEY",
  );
  const email = requireEnvValue(options.email, "DEMO_EMAIL");
  const password = requireEnvValue(options.password, "DEMO_PASSWORD");
  const allowProduction =
    options.allowProduction === true ||
    process.env.DEMO_ALLOW_PRODUCTION === "1";

  assertSafeDemoTarget(url, allowProduction);

  const admin = createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const user = await ensureDemoUser(admin, email, password);
  const existingProfile = await loadProfile(admin, user.id);

  if (existingProfile) {
    const hasDemoDataHint =
      (existingProfile.subscription_note ?? "").includes(DEMO_ACCOUNT_MARKER) ||
      existingProfile.full_name === DEMO_FULL_NAME;

    if (hasDemoDataHint) {
      assertDemoIsolation(existingProfile);
      await wipeDemoUserData(admin, user.id);
    } else {
      // First seed on a fresh auth user — profile may exist from trigger with no marker yet.
      // Only wipe if the user already has wallets/categories (would indicate a real account).
      const { count } = await admin
        .from("wallets")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id);

      if ((count ?? 0) > 0) {
        assertDemoIsolation(existingProfile);
      }
    }
  }

  await markDemoProfile(admin, user.id, email);

  // Re-assert after marking, then wipe again for a clean slate on re-runs that
  // already wiped above, or first runs that had no prior demo data.
  const marked = await loadProfile(admin, user.id);
  assertDemoIsolation(marked);
  await wipeDemoUserData(admin, user.id);
  await markDemoProfile(admin, user.id, email);

  const dataset = buildDemoDataset(options.referenceDate ?? new Date());
  const wallets = await insertWallets(admin, user.id, dataset);
  const categories = await insertCategories(admin, user.id, dataset);
  await insertTransactions(admin, user.id, dataset, wallets, categories);

  const userClient = createClient(url, anonKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { error: signInError } = await userClient.auth.signInWithPassword({
    email,
    password,
  });

  if (signInError) {
    throw new Error(`Demo user sign-in failed: ${signInError.message}`);
  }

  await executeTransfers(userClient, dataset, wallets);
  await insertPlans(admin, user.id, dataset, categories);
  await insertSavingsGoals(admin, user.id, dataset);
  await insertRecurring(admin, user.id, dataset, wallets, categories);
  await insertDebts(admin, user.id, dataset);

  const { data: walletRows, error: walletLoadError } = await admin
    .from("wallets")
    .select("*")
    .eq("user_id", user.id);

  if (walletLoadError || !walletRows) {
    throw new Error(walletLoadError?.message ?? "Failed loading wallets for verify");
  }

  const { data: txRows, error: txLoadError } = await admin
    .from("transactions")
    .select("*")
    .eq("user_id", user.id);

  if (txLoadError || !txRows) {
    throw new Error(txLoadError?.message ?? "Failed loading transactions for verify");
  }

  assertDemoBalancesConsistent(walletRows as Wallet[], txRows as Transaction[]);

  const expected = computeExpectedBalances(dataset);
  const walletBalances: Record<string, number> = {};

  for (const wallet of dataset.wallets) {
    const row = (walletRows as Wallet[]).find((item) => item.name === wallet.name);
    if (!row) {
      continue;
    }
    const live = calculateWalletBalance(row, txRows as Transaction[]);
    walletBalances[wallet.key] = live;
    const expectedBalance = expected[wallet.key];
    if (
      expectedBalance != null &&
      Math.abs(live - expectedBalance) > 0.02
    ) {
      throw new Error(
        `Wallet ${wallet.key} balance ${live} != dataset expected ${expectedBalance}`,
      );
    }
  }

  await userClient.auth.signOut();

  return {
    userId: user.id,
    email,
    walletBalances,
    expectedBalances: expected,
    transactionCount: dataset.transactions.length,
    transferCount: dataset.transfers.length,
    categoryCount: dataset.categories.length,
    planCount: dataset.plans.length,
    savingsGoalCount: dataset.savingsGoals.length,
    recurringCount: dataset.recurring.length,
    debtCount: dataset.debts.length,
  };
}
