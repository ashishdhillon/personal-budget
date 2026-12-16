import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { reconciliationToFirebase } from "@/lib/firebase/schema/reconciliations";
import {
  makeReconciliation,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";
import {
  getReconciliation,
  listHoldingSnapshots,
  saveReconciliation,
} from "@/server/data/reconciliations";

const get = vi.fn();
const transaction = vi.fn();
const ref = vi.fn();

beforeEach(() => {
  ref.mockReturnValue({ get, transaction });
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getReconciliation", () => {
  it("reads the caller's record for the month", async () => {
    get.mockResolvedValue({ exists: () => false });
    await getReconciliation("uid-1", "2026-11");
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliations/2026-11");
  });

  it("returns undefined when the month was never saved", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
  });

  it("maps the stored record to a reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-10" });
    get.mockResolvedValue({
      exists: () => true,
      val: () => reconciliationToFirebase(reconciliation),
    });
    expect(await getReconciliation("uid-1", "2026-10")).toEqual(reconciliation);
  });
});

describe("getReconciliation with a malformed record", () => {
  it("reads it as never saved", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({ alreadyInvestedThisMonth: "not a number" }),
    });
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
  });
});

type Update = (current: unknown) => unknown;

/**
 * Runs a transaction as the database does: the first call gets `null`, as the
 * record isn't read yet, and a result based on it is dropped if there is one.
 */
function storeRecord(stored: unknown) {
  const store = { record: stored };
  transaction.mockImplementation((update: Update) => {
    const first = update(null);
    const next =
      store.record === null || first === undefined
        ? first
        : update(store.record);
    if (next !== undefined) {
      store.record = next;
    }
    return Promise.resolve({
      committed: next !== undefined,
      snapshot: { exists: () => store.record !== null },
    });
  });
  return store;
}

const older = makeReconciliation({
  savedAt: new Date("2026-11-28T09:00:00.000Z"),
});
const newer = makeReconciliation({
  alreadyInvestedThisMonth: 75,
  savedAt: new Date("2026-11-29T09:00:00.000Z"),
});
const savedAt = new Date("2026-11-30T18:00:00.000Z");

function save(replacesSavedAt: Date | undefined) {
  return saveReconciliation("uid-1", "2026-11", makeSaveReconciliationInput(), {
    replacesSavedAt,
    savedAt,
  });
}

describe("saveReconciliation", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  it("writes to the caller's record for the month", async () => {
    storeRecord(null);
    await save(undefined);
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliations/2026-11");
  });

  it("keeps an unconfirmed save from other reads on the server", async () => {
    storeRecord(null);
    await save(undefined);
    expect(transaction).toHaveBeenCalledWith(
      expect.any(Function),
      undefined,
      false,
    );
  });

  it.each([
    ["a month that was never saved", null, undefined],
    [
      "the copy it was edited from",
      reconciliationToFirebase(older),
      older.savedAt,
    ],
    ["a malformed record", { savedAt: 5 }, undefined],
    [
      "a record with an unreadable save time",
      { ...reconciliationToFirebase(older), savedAt: "yesterday" },
      undefined,
    ],
  ])("replaces %s", async (_name, stored, replacesSavedAt) => {
    const store = storeRecord(stored);
    await save(replacesSavedAt);
    expect(store.record).toEqual(
      reconciliationToFirebase(makeReconciliation({ savedAt })),
    );
  });

  it.each([
    ["a newer copy", reconciliationToFirebase(newer), older.savedAt],
    [
      "a copy saved since the month was opened unsaved",
      reconciliationToFirebase(newer),
      undefined,
    ],
    ["a record that is gone", null, older.savedAt],
  ])("leaves %s as it was", async (_name, stored, replacesSavedAt) => {
    const store = storeRecord(stored);
    await save(replacesSavedAt);
    expect(store.record).toEqual(stored);
  });

  it("returns the saved reconciliation", async () => {
    storeRecord(reconciliationToFirebase(older));
    expect(await save(older.savedAt)).toEqual(makeReconciliation({ savedAt }));
  });

  it.each([
    ["there is a newer copy", reconciliationToFirebase(newer)],
    ["the record is gone", null],
  ])("returns undefined when %s", async (_name, stored) => {
    storeRecord(stored);
    expect(await save(older.savedAt)).toBeUndefined();
  });
});

describe("listHoldingSnapshots", () => {
  const endAt = vi.fn();
  const orderByKey = vi.fn();

  function storeMonths(months: Record<string, Record<string, number>>) {
    ref.mockReturnValue({ orderByKey });
    orderByKey.mockReturnValue({ endAt });
    endAt.mockReturnValue({ get });
    get.mockResolvedValue({
      exists: () => Object.keys(months).length > 0,
      val: () =>
        Object.fromEntries(
          Object.entries(months).map(([month, holdingBalances]) => [
            month,
            reconciliationToFirebase(
              makeReconciliation({ holdingBalances, month }),
            ),
          ]),
        ),
    });
  }

  it("reads the caller's months up to the month asked for", async () => {
    storeMonths({});
    await listHoldingSnapshots("uid-1", "2026-11");
    expect(endAt).toHaveBeenCalledWith("2026-11");
  });

  it("returns nothing when no month was saved", async () => {
    storeMonths({});
    expect(await listHoldingSnapshots("uid-1", "2026-11")).toEqual([]);
  });

  it("returns each month's holding balances", async () => {
    storeMonths({ "2026-09": { stocks: 100 }, "2026-10": { stocks: 250 } });
    expect(await listHoldingSnapshots("uid-1", "2026-11")).toEqual([
      { holdingBalances: { stocks: 100 }, month: "2026-09" },
      { holdingBalances: { stocks: 250 }, month: "2026-10" },
    ]);
  });

  it("skips a month saved without holding balances", async () => {
    storeMonths({ "2026-09": { stocks: 100 }, "2026-10": {} });
    expect(
      (await listHoldingSnapshots("uid-1", "2026-11")).map((s) => s.month),
    ).toEqual(["2026-09"]);
  });
});
