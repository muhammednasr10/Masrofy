export type UnlockPaymentMethod = "vodafone_cash" | "instapay" | "bank_transfer" | "other";

export const UNLOCK_PAYMENT_METHODS: Array<{
  id: UnlockPaymentMethod;
  labelAr: string;
  labelEn: string;
}> = [
  { id: "vodafone_cash", labelAr: "فودافون كاش", labelEn: "Vodafone Cash" },
  { id: "instapay", labelAr: "انستاباي", labelEn: "InstaPay" },
  { id: "bank_transfer", labelAr: "تحويل بنكي", labelEn: "Bank transfer" },
  { id: "other", labelAr: "طريقة أخرى", labelEn: "Other" },
];

export function paymentMethodLabel(method: UnlockPaymentMethod, lang: "ar" | "en" = "ar") {
  const row = UNLOCK_PAYMENT_METHODS.find((item) => item.id === method);
  if (!row) {
    return method;
  }

  return lang === "en" ? row.labelEn : row.labelAr;
}

/** Encode payment details into the unlock-request note field. */
export function buildUnlockPaymentNote(input: {
  method: UnlockPaymentMethod;
  reference?: string | null;
  extra?: string | null;
  lang?: "ar" | "en";
}) {
  const lang = input.lang ?? "ar";
  const parts = [
    lang === "en" ? "Payment" : "الدفع",
    paymentMethodLabel(input.method, lang),
  ];

  const reference = input.reference?.trim();
  if (reference) {
    parts.push(lang === "en" ? `Ref: ${reference}` : `مرجع: ${reference}`);
  }

  const extra = input.extra?.trim();
  if (extra) {
    parts.push(extra);
  }

  return parts.join(" — ");
}
