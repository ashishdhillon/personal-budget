import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  ref: vi.fn(),
  set: vi.fn(),
  update: vi.fn(),
  push: vi.fn(),
  remove: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import { getDatabase, push, ref, remove, set, update } from "firebase/database";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import {
  createReconciliationAccount,
  deleteReconciliationAccount,
  getReconciliationAccounts,
  updateReconciliationAccount,
} from "@/services/reconciliation-accounts";

const mockDb = { type: "mock-db" };
const mockRef = { type: "mock-ref" };

beforeEach(() => {
  vi.mocked(getDatabase).mockReturnValue(mockDb as never);
  vi.mocked(ref).mockReturnValue(mockRef as never);
});

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe("getReconciliationAccounts", () => {
  it("requests the caller's accounts from the API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ accounts: [] })));
    vi.stubGlobal("fetch", fetchMock);
    await getReconciliationAccounts();
    expect(fetchMock).toHaveBeenCalledWith("/api/reconciliation-accounts");
  });

  it("returns the accounts from the response", async () => {
    const accounts = [
      {
        id: "account-1",
        name: "Pursue Checking",
        targetFloat: 2000,
        tier: ReconciliationAccountTier.ShortTerm,
      },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ accounts }))),
    );
    expect(await getReconciliationAccounts()).toEqual(accounts);
  });

  it("throws when the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 401 })),
    );
    await expect(getReconciliationAccounts()).rejects.toThrow("401");
  });
});

describe("createReconciliationAccount", () => {
  it("pushes to firebase and returns the new account", async () => {
    const newRef = { key: "account-new", type: "new-ref" };
    vi.mocked(push).mockReturnValue(newRef as never);
    vi.mocked(set).mockResolvedValue(undefined);

    const result = await createReconciliationAccount("uid-1", {
      name: "Savings",
      tier: ReconciliationAccountTier.Reserve,
      targetFloat: 5000,
    });

    expect(push).toHaveBeenCalledWith(mockRef);
    expect(result.id).toBe("account-new");
    expect(result.name).toBe("Savings");
  });

  it("throws when the new ref has no key", async () => {
    vi.mocked(push).mockReturnValue({ key: null } as never);
    await expect(
      createReconciliationAccount("uid-1", {
        name: "Savings",
        tier: ReconciliationAccountTier.Reserve,
        targetFloat: 5000,
      }),
    ).rejects.toThrow("Failed to generate reconciliation account key");
  });
});

describe("updateReconciliationAccount", () => {
  it("calls update with the partial fields", async () => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateReconciliationAccount("uid-1", "account-1", {
      targetFloat: 3000,
    });
    expect(update).toHaveBeenCalledWith(mockRef, { targetFloat: 3000 });
  });

  it.each([
    ["stores a target float of 0", 0, 0],
    ["removes a cleared target float", undefined, null],
  ])("%s", async (_name, targetFloat, stored) => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateReconciliationAccount("uid-1", "account-1", { targetFloat });
    expect(update).toHaveBeenLastCalledWith(mockRef, { targetFloat: stored });
  });

  it("writes a new tier to the existing account", async () => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateReconciliationAccount("uid-1", "account-1", {
      tier: ReconciliationAccountTier.Reserve,
    });
    expect(update).toHaveBeenCalledWith(mockRef, {
      tier: ReconciliationAccountTier.Reserve,
    });
  });
});

describe("deleteReconciliationAccount", () => {
  it("calls remove on the account ref", async () => {
    vi.mocked(remove).mockResolvedValue(undefined);
    await deleteReconciliationAccount("uid-1", "account-1");
    expect(remove).toHaveBeenCalledWith(mockRef);
  });
});
