import {
  canUseLocalStorage,
  readLocalStorageItem,
  removeLocalStorageItem,
  writeLocalStorageItem,
} from "@/lib/browser/local-storage";

const STORAGE_KEY = "masrofy_household_friend_v1";

export function getHouseholdFriendId() {
  if (!canUseLocalStorage()) {
    return null;
  }
  return readLocalStorageItem(STORAGE_KEY);
}

export function setHouseholdFriendId(friendUserId: string | null) {
  if (!canUseLocalStorage()) {
    return;
  }

  if (!friendUserId) {
    removeLocalStorageItem(STORAGE_KEY);
    return;
  }

  writeLocalStorageItem(STORAGE_KEY, friendUserId);
}

export function buildHouseholdPlanSummary(input: {
  myExpense: number;
  myIncome: number;
  partnerExpense: number;
  partnerIncome: number;
  myPlannedExpense: number | null;
}) {
  const combinedExpense = input.myExpense + input.partnerExpense;
  const combinedIncome = input.myIncome + input.partnerIncome;
  const planned = input.myPlannedExpense;
  return {
    combinedExpense,
    combinedIncome,
    remainingVsPlan: planned == null ? null : planned - combinedExpense,
  };
}
