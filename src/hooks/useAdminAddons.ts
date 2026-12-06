"use client";

import type { Dispatch, SetStateAction } from "react";
import { createClient } from "@/lib/supabase/client";
import type { SubscriptionAddonPack } from "@/lib/subscriptions/addon-packs";
import type { AddonUnlockReceiptAdminRow } from "@/lib/subscriptions/addon-receipts";
import type { AddonUnlockRequestAdminRow } from "@/lib/subscriptions/addon-requests";
import type { SubscriptionAddon } from "@/lib/subscriptions/addons";
import type { AddonUsageSummary } from "@/lib/subscriptions/addon-usage";
import {
  adminResolveUnlockRequest,
  adminSetProfileAddon,
  adminUpsertAddonPack,
  adminUpsertSubscriptionAddon,
} from "@/lib/subscriptions/addons-api";
import { refreshAdminUnlockReceipts } from "@/lib/subscriptions/addons-receipts-api";

export function useAdminAddons(
  addons: SubscriptionAddon[],
  setAddons: Dispatch<SetStateAction<SubscriptionAddon[]>>,
  packs: SubscriptionAddonPack[],
  setPacks: Dispatch<SetStateAction<SubscriptionAddonPack[]>>,
  setRequests: Dispatch<SetStateAction<AddonUnlockRequestAdminRow[]>>,
  setReceipts: Dispatch<SetStateAction<AddonUnlockReceiptAdminRow[]>>,
  setActingId: (id: string | null) => void,
  setError: (error: string | null) => void,
  setMessage: (message: string | null) => void,
) {
  async function saveAddon(input: {
    featureKey: string;
    price: number;
    requiresPurchase: boolean;
    isActive: boolean;
  }) {
    setActingId(`addon:${input.featureKey}`);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { addon, error } = await adminUpsertSubscriptionAddon(supabase, input);

    if (error || !addon) {
      setError(error ?? "failed");
      setActingId(null);
      return false;
    }

    setAddons((current) =>
      current.map((row) => (row.feature_key === addon.feature_key ? addon : row)),
    );
    setMessage("addon-saved");
    setActingId(null);
    return true;
  }

  async function savePack(input: {
    packKey: string;
    price: number;
    isActive: boolean;
  }) {
    setActingId(`pack:${input.packKey}`);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { pack, error } = await adminUpsertAddonPack(supabase, input);

    if (error || !pack) {
      setError(error ?? "failed");
      setActingId(null);
      return false;
    }

    setPacks((current) =>
      current.map((row) => (row.pack_key === pack.pack_key ? pack : row)),
    );
    setMessage("pack-saved");
    setActingId(null);
    return true;
  }

  async function setProfileAddon(input: {
    userId: string;
    featureKey: string;
    unlocked: boolean;
  }) {
    setActingId(`profile-addon:${input.userId}:${input.featureKey}`);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { error } = await adminSetProfileAddon(supabase, input);

    if (error) {
      setError(error);
      setActingId(null);
      return false;
    }

    if (input.unlocked) {
      await refreshAdminUnlockReceipts(supabase, setReceipts);
    }

    setMessage("profile-addon-saved");
    setActingId(null);
    return true;
  }

  async function resolveRequest(input: { requestId: string; approve: boolean }) {
    setActingId(`request:${input.requestId}`);
    setError(null);
    setMessage(null);

    const supabase = createClient();
    const { request, error } = await adminResolveUnlockRequest(supabase, input);

    if (error || !request) {
      setError(error ?? "failed");
      setActingId(null);
      return false;
    }

    setRequests((current) =>
      current.map((row) => (row.id === request.id ? { ...row, ...request } : row)),
    );

    if (input.approve) {
      await refreshAdminUnlockReceipts(supabase, setReceipts);
    }

    setMessage("request-resolved");
    setActingId(null);
    return true;
  }

  return {
    saveAddon,
    savePack,
    setProfileAddon,
    resolveRequest,
    addons,
    packs,
  };
}

export type { AddonUsageSummary };
