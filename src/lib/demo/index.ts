export {
  DEMO_ACCOUNT_MARKER,
  DEMO_CATEGORY_DEFS,
  DEMO_CURRENCY,
  DEMO_FULL_NAME,
  DEMO_SEED_NOTE_PREFIX,
  DEMO_WALLET_DEFS,
  KNOWN_PRODUCTION_SUPABASE_HOST,
  type DemoCategoryKey,
  type DemoWalletKey,
} from "@/lib/demo/constants";

export {
  buildDemoDataset,
  computeExpectedBalances,
  dateInMonth,
  type DemoDataset,
  type DemoDatasetCategory,
  type DemoDatasetDebt,
  type DemoDatasetPlan,
  type DemoDatasetRecurring,
  type DemoDatasetSavingsGoal,
  type DemoDatasetTransaction,
  type DemoDatasetTransfer,
  type DemoDatasetWallet,
  type DemoMonthKey,
} from "@/lib/demo/dataset";

export { assertDemoBalancesConsistent } from "@/lib/demo/balances";

export {
  assertDemoIsolation,
  assertSafeDemoTarget,
  ensureDemoUser,
  seedDemoAccount,
  wipeDemoUserData,
  type SeedDemoAccountOptions,
  type SeedDemoAccountResult,
} from "@/lib/demo/seed";
