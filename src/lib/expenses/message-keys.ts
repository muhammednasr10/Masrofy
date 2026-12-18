type Translate = (key: string, params?: Record<string, string | number>) => string;

export function isExpenseMessageKey(message: string) {
  return message.startsWith("expenses.");
}

/** Translate expense feedback keys, including `key|param|param` encodings. */
export function translateExpenseFeedback(message: string, t: Translate) {
  if (!isExpenseMessageKey(message)) {
    return message;
  }

  const [key, ...params] = message.split("|");

  if (key === "expenses.errPersonalHardBlock") {
    return t(key, { amount: params[0] ?? "" });
  }

  if (
    key === "expenses.msgSavedOfflineBatch" ||
    key === "expenses.msgDeletedBatch" ||
    key === "expenses.msgDeletedOfflineBatch" ||
    key === "expenses.msgImportSuccess" ||
    key === "expenses.errPartialSave"
  ) {
    return t(key, { count: params[0] ?? "0" });
  }

  if (key === "expenses.msgPartialSave") {
    return t(key, { saved: params[0] ?? "0", failed: params[1] ?? "0" });
  }

  if (key === "expenses.msgSavedBatch") {
    const hint = params[1] ?? "none";
    const hintText =
      hint === "debts"
        ? t("expenses.msgSavedDebtsSuffix")
        : hint === "custody"
          ? t("expenses.msgSavedCustodySuffix")
          : "";
    return t(key, { count: params[0] ?? "0", hint: hintText });
  }

  if (key === "expenses.errVoiceFailed") {
    return t(key, { code: params[0] ?? "unknown" });
  }

  if (key === "expenses.warnImageRawText") {
    return t(key, { text: params.join("|") });
  }

  return t(key);
}
