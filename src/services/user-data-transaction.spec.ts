import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("firebase/database", () => ({
  getDatabase: vi.fn(),
  ref: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock("@/lib/firebase/client", () => ({
  getClientApp: vi.fn(() => ({ name: "mock-app" })),
}));

import { ref, runTransaction } from "firebase/database";

import type { StoredUserData } from "@/lib/user-data";
import { runUserDataTransaction } from "@/services/user-data-transaction";

type Updater = (current: StoredUserData | null) => unknown;

const STORED: StoredUserData = { budgetLedgerTransactions: { a: {} } };
const WRITTEN: StoredUserData = { budgetLedgerTransactions: { b: {} } };

/** The update function `runTransaction` was given. */
function updater(): Updater {
  const call = vi.mocked(runTransaction).mock.calls[0];
  if (call === undefined) throw new Error("runTransaction was not called");
  return call[1] as Updater;
}

beforeEach(() => {
  vi.mocked(ref).mockImplementation(
    (_db, path) => ({ path: path ?? "" }) as never,
  );
  vi.mocked(runTransaction).mockResolvedValue({ committed: true } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("runUserDataTransaction", () => {
  it("runs over the user's whole data", async () => {
    await runUserDataTransaction("uid-1", () => WRITTEN);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[0]).toEqual({
      path: "users/uid-1",
    });
  });

  it("waits for the server before showing the change", async () => {
    await runUserDataTransaction("uid-1", () => WRITTEN);
    expect(vi.mocked(runTransaction).mock.calls[0]?.[2]).toEqual({
      applyLocally: false,
    });
  });

  it("hands a null back", async () => {
    await runUserDataTransaction("uid-1", () => WRITTEN);
    expect(updater()(null)).toBeNull();
  });

  it("never gives update a null", async () => {
    const update = vi.fn(() => WRITTEN);
    await runUserDataTransaction("uid-1", update);
    updater()(null);
    expect(update).not.toHaveBeenCalled();
  });

  it("stores what update returns for the stored data", async () => {
    await runUserDataTransaction("uid-1", (current) =>
      current === STORED ? WRITTEN : undefined,
    );
    expect(updater()(STORED)).toBe(WRITTEN);
  });
});
