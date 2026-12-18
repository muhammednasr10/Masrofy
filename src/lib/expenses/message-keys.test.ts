import { describe, expect, it } from "vitest";
import {
  isExpenseMessageKey,
  localizeExpenseNote,
  translateExpenseFeedback,
} from "@/lib/expenses/message-keys";

describe("translateExpenseFeedback", () => {
  const t = (key: string, params?: Record<string, string | number>) => {
    if (key === "expenses.errPersonalHardBlock") {
      return `blocked:${params?.amount ?? ""}`;
    }
    if (key === "expenses.msgSavedBatch") {
      return `saved:${params?.count ?? ""}${params?.hint ?? ""}`;
    }
    if (key === "expenses.msgSavedDebtsSuffix") {
      return "+debts";
    }
    if (key === "expenses.msgSavedCustodySuffix") {
      return "+custody";
    }
    if (key === "expenses.msgPartialSave") {
      return `partial:${params?.saved}/${params?.failed}`;
    }
    return key;
  };

  it("detects expense keys", () => {
    expect(isExpenseMessageKey("expenses.msgSaved")).toBe(true);
    expect(isExpenseMessageKey("wallets.msgAdded")).toBe(false);
  });

  it("passes through non-key messages", () => {
    expect(translateExpenseFeedback("raw supabase error", t)).toBe("raw supabase error");
  });

  it("decodes hard-block amount params", () => {
    expect(translateExpenseFeedback("expenses.errPersonalHardBlock|EGP 200.00", t)).toBe(
      "blocked:EGP 200.00",
    );
  });

  it("decodes batch save hints", () => {
    expect(translateExpenseFeedback("expenses.msgSavedBatch|3|debts", t)).toBe(
      "saved:3+debts",
    );
    expect(translateExpenseFeedback("expenses.msgSavedBatch|2|custody", t)).toBe(
      "saved:2+custody",
    );
    expect(translateExpenseFeedback("expenses.msgSavedBatch|1|none", t)).toBe("saved:1");
  });

  it("decodes partial save params", () => {
    expect(translateExpenseFeedback("expenses.msgPartialSave|4|1", t)).toBe("partial:4/1");
  });

  it("decodes voice failure and image raw-text params", () => {
    const rich = (key: string, params?: Record<string, string | number>) => {
      if (key === "expenses.errVoiceFailed") {
        return `voice:${params?.code ?? ""}`;
      }
      if (key === "expenses.warnImageRawText") {
        return `raw:${params?.text ?? ""}`;
      }
      return t(key, params);
    };

    expect(translateExpenseFeedback("expenses.errVoiceFailed|network", rich)).toBe(
      "voice:network",
    );
    expect(translateExpenseFeedback("expenses.warnImageRawText|hello|world", rich)).toBe(
      "raw:hello|world",
    );
  });

  it("localizes receipt note keys and wallet segments", () => {
    const rich = (key: string, params?: Record<string, string | number>) => {
      if (key === "expenses.imageTotalNote") {
        return "Receipt total";
      }
      if (key === "expenses.imageWalletNote") {
        return `Wallet: ${params?.name ?? ""}`;
      }
      return t(key, params);
    };

    expect(localizeExpenseNote("expenses.imageTotalNote", rich)).toBe("Receipt total");
    expect(
      localizeExpenseNote("expenses.imageTotalNote — expenses.imageWalletNote|Cash", rich),
    ).toBe("Receipt total — Wallet: Cash");
  });
});
