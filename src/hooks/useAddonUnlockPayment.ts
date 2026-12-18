"use client";

import { useState } from "react";
import {
  buildUnlockPaymentNote,
  type UnlockPaymentMethod,
} from "@/lib/subscriptions/payment-methods";

export function useAddonUnlockPayment(lang: "ar" | "en") {
  const [paymentMethod, setPaymentMethod] = useState<UnlockPaymentMethod>("vodafone_cash");
  const [paymentReference, setPaymentReference] = useState("");
  const [paymentNote, setPaymentNote] = useState("");

  function buildNote() {
    return buildUnlockPaymentNote({
      method: paymentMethod,
      reference: paymentReference,
      extra: paymentNote,
      lang,
    });
  }

  return {
    paymentMethod,
    paymentReference,
    paymentNote,
    setPaymentMethod,
    setPaymentReference,
    setPaymentNote,
    buildNote,
  };
}
