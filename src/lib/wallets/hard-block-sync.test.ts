import { beforeEach, describe, expect, it, vi } from "vitest";

const writeCashBalanceHardBlock = vi.hoisted(() => vi.fn());
const writeCustodyHardBlock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/wallets/cash-hard-block-prefs", () => ({
  writeCashBalanceHardBlock,
}));

vi.mock("@/lib/custody/hard-block-prefs", () => ({
  writeCustodyHardBlock,
}));

import {
  hydrateSpendHardBlockPrefs,
  persistSpendHardBlockPrefs,
} from "@/lib/wallets/hard-block-sync";

function mockSupabase(options: {
  user?: { id: string } | null;
  updateError?: { message: string } | null;
  selectData?: { cash_hard_block?: boolean | null; custody_hard_block?: boolean | null } | null;
  selectError?: { message: string } | null;
}) {
  const updateEq = vi.fn(async () => ({ error: options.updateError ?? null }));
  const update = vi.fn(() => ({ eq: updateEq }));
  const maybeSingle = vi.fn(async () => ({
    data: options.selectData ?? null,
    error: options.selectError ?? null,
  }));
  const select = vi.fn(() => ({ maybeSingle }));
  const from = vi.fn(() => ({ update, select }));
  const getUser = vi.fn(async () => ({
    data: { user: options.user === undefined ? { id: "u1" } : options.user },
  }));

  return {
    client: {
      auth: { getUser },
      from,
    } as never,
    update,
    updateEq,
    select,
    maybeSingle,
    getUser,
  };
}

describe("hard-block sync", () => {
  beforeEach(() => {
    writeCashBalanceHardBlock.mockReset();
    writeCustodyHardBlock.mockReset();
  });

  it("mirrors prefs locally and persists to profiles when signed in", async () => {
    const { client, update, updateEq } = mockSupabase({});

    await persistSpendHardBlockPrefs(client, {
      cashHardBlock: true,
      custodyHardBlock: false,
    });

    expect(writeCashBalanceHardBlock).toHaveBeenCalledWith(true);
    expect(writeCustodyHardBlock).toHaveBeenCalledWith(false);
    expect(update).toHaveBeenCalledWith({
      cash_hard_block: true,
      custody_hard_block: false,
    });
    expect(updateEq).toHaveBeenCalledWith("id", "u1");
  });

  it("skips the profile write when there is no signed-in user", async () => {
    const { client, update } = mockSupabase({ user: null });

    await persistSpendHardBlockPrefs(client, {
      cashHardBlock: true,
      custodyHardBlock: true,
    });

    expect(writeCashBalanceHardBlock).toHaveBeenCalledWith(true);
    expect(writeCustodyHardBlock).toHaveBeenCalledWith(true);
    expect(update).not.toHaveBeenCalled();
  });

  it("ignores missing-column errors from pre-059 schemas", async () => {
    const { client } = mockSupabase({
      updateError: { message: "column cash_hard_block does not exist" },
    });

    await expect(
      persistSpendHardBlockPrefs(client, {
        cashHardBlock: false,
        custodyHardBlock: true,
      }),
    ).resolves.toBeUndefined();
  });

  it("hydrates local mirrors from server prefs", async () => {
    const { client } = mockSupabase({
      selectData: { cash_hard_block: true, custody_hard_block: false },
    });

    const prefs = await hydrateSpendHardBlockPrefs(client);

    expect(prefs).toEqual({ cashHardBlock: true, custodyHardBlock: false });
    expect(writeCashBalanceHardBlock).toHaveBeenCalledWith(true);
    expect(writeCustodyHardBlock).toHaveBeenCalledWith(false);
  });

  it("returns null when hydration cannot read a profile row", async () => {
    const { client } = mockSupabase({
      selectData: null,
      selectError: { message: "not found" },
    });

    await expect(hydrateSpendHardBlockPrefs(client)).resolves.toBeNull();
    expect(writeCashBalanceHardBlock).not.toHaveBeenCalled();
  });
});
