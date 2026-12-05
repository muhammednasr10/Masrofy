/**
 * CLI: seed an isolated Masrofy demo account with realistic EGP data.
 *
 * Usage:
 *   npm run seed:demo
 *
 * Required env (from process env and/or .env.local / .env):
 *   NEXT_PUBLIC_SUPABASE_URL
 *   NEXT_PUBLIC_SUPABASE_ANON_KEY
 *   SUPABASE_SERVICE_ROLE_KEY
 *   DEMO_EMAIL
 *   DEMO_PASSWORD
 *
 * Optional:
 *   DEMO_ALLOW_PRODUCTION=1  — allow known production Supabase host
 */
import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { seedDemoAccount } from "../src/lib/demo/seed";

function loadEnvFile(filePath: string) {
  if (!existsSync(filePath)) {
    return;
  }

  const text = readFileSync(filePath, "utf8");

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();

    if (!line || line.startsWith("#")) {
      continue;
    }

    const eq = line.indexOf("=");

    if (eq <= 0) {
      continue;
    }

    const key = line.slice(0, eq).trim();
    let value = line.slice(eq + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}

function requireEnv(name: string) {
  const value = process.env[name]?.trim();

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

async function main() {
  const root = process.cwd();
  loadEnvFile(resolve(root, ".env.local"));
  loadEnvFile(resolve(root, ".env"));

  const result = await seedDemoAccount({
    url: requireEnv("NEXT_PUBLIC_SUPABASE_URL"),
    anonKey: requireEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
    serviceRoleKey: requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    email: requireEnv("DEMO_EMAIL"),
    password: requireEnv("DEMO_PASSWORD"),
    allowProduction: process.env.DEMO_ALLOW_PRODUCTION === "1",
  });

  console.log("Demo account seeded successfully.");
  console.log(`  user id:          ${result.userId}`);
  console.log(`  email:            ${result.email}`);
  console.log(`  categories:       ${result.categoryCount}`);
  console.log(`  income/expense:   ${result.transactionCount}`);
  console.log(`  transfers:        ${result.transferCount}`);
  console.log(`  plans:            ${result.planCount}`);
  console.log(`  savings goals:    ${result.savingsGoalCount}`);
  console.log(`  recurring:        ${result.recurringCount}`);
  console.log(`  debts:            ${result.debtCount}`);
  console.log("  wallet balances:");

  for (const [key, balance] of Object.entries(result.walletBalances)) {
    const expected = result.expectedBalances[key];
    console.log(`    ${key}: ${balance}${expected != null ? ` (expected ${expected})` : ""}`);
  }
}

main().catch((error) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`seed:demo failed: ${message}`);
  process.exitCode = 1;
});
