import { afterEach, describe, expect, it, vi } from "vitest";

const { ref, set } = vi.hoisted(() => {
  const set = vi.fn(() => Promise.resolve());
  const ref = vi.fn(() => ({ set }));
  return { ref, set };
});

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: () => ({ ref }),
}));

import { restoreUserData } from "@/server/data/user-restore";

afterEach(() => {
  vi.clearAllMocks();
});

describe("restoreUserData", () => {
  it("writes only the caller's tree", async () => {
    await restoreUserData("uid-1", { settings: {} });
    expect(ref.mock.calls).toEqual([["users/uid-1"]]);
  });

  it("replaces the tree with the data in one write", async () => {
    const data = { budgetLedgers: { "ledger-1": { name: "Groceries" } } };
    await restoreUserData("uid-1", data);
    expect(set.mock.calls).toEqual([[data]]);
  });

  it("refuses an empty uid, which would replace every user", async () => {
    await expect(restoreUserData("", {})).rejects.toThrow();
  });

  it("writes nothing for an unsafe uid", async () => {
    await restoreUserData("a/b", {}).catch(() => undefined);
    expect(set).not.toHaveBeenCalled();
  });
});
