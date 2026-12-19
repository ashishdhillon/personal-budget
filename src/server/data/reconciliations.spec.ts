import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

const { reportUnreadableRecord } = vi.hoisted(() => ({
  reportUnreadableRecord: vi.fn(),
}));

vi.mock("@/lib/firebase/unreadable-records", () => ({
  reportUnreadableRecord,
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { closedMonthToFirebase } from "@/lib/firebase/schema/closed-months";
import {
  makeClosedMonth,
  makeReconciliation,
  toStoredReconciliation,
} from "@/lib/reconciliation/fixtures";
import {
  getReconciliation,
  listHoldingSnapshots,
  listOpenMonths,
  listReconciliations,
  patchReconciliation,
  writeClosedMonth,
} from "@/server/data/reconciliations";

const get = vi.fn();
const update = vi.fn();
const transaction = vi.fn();
const child = vi.fn();
const ref = vi.fn();

beforeEach(() => {
  child.mockReturnValue({ transaction });
  ref.mockReturnValue({ child, get, update });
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

  it("returns undefined when nothing has been entered for the month", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
  });

  it("maps the stored record to a reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-10" });
    get.mockResolvedValue({
      exists: () => true,
      val: () => toStoredReconciliation(reconciliation),
    });
    expect(await getReconciliation("uid-1", "2026-10")).toEqual(reconciliation);
  });
});

describe("getReconciliation with a malformed record", () => {
  beforeEach(() => {
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({ alreadyInvestedThisMonth: "not a number" }),
    });
  });

  it("reads it as blank", async () => {
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
  });

  it("reports it by its path", async () => {
    await getReconciliation("uid-1", "2026-11");
    expect(reportUnreadableRecord).toHaveBeenCalledWith(
      "reconciliations/2026-11",
      expect.any(Error),
    );
  });
});

describe("patchReconciliation", () => {
  const updatedAt = new Date("2026-11-30T18:00:00.000Z");

  it("writes to the caller's record for the month", async () => {
    await patchReconciliation("uid-1", "2026-11", {}, updatedAt);
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliations/2026-11");
  });

  it("writes only the named inputs, with the update time", async () => {
    await patchReconciliation(
      "uid-1",
      "2026-11",
      { accountBalances: { a1: 1500 }, holdingBalances: { h1: null } },
      updatedAt,
    );
    expect(update).toHaveBeenCalledExactlyOnceWith({
      "accountBalances/a1": 1500,
      "holdingBalances/h1": null,
      updatedAt: "2026-11-30T18:00:00.000Z",
    });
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
            toStoredReconciliation(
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

  it("returns nothing when no month has inputs", async () => {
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

  it("skips a month without holding balances", async () => {
    storeMonths({ "2026-09": { stocks: 100 }, "2026-10": {} });
    expect(
      (await listHoldingSnapshots("uid-1", "2026-11")).map((s) => s.month),
    ).toEqual(["2026-09"]);
  });
});

describe("listReconciliations", () => {
  const endAt = vi.fn();
  const orderByKey = vi.fn();
  const startAt = vi.fn();

  function storeMonths(records: Record<string, unknown>) {
    ref.mockReturnValue({ orderByKey });
    orderByKey.mockReturnValue({ startAt });
    startAt.mockReturnValue({ endAt });
    endAt.mockReturnValue({ get });
    get.mockResolvedValue({
      exists: () => Object.keys(records).length > 0,
      val: () => records,
    });
  }

  it("reads the caller's months in the range", async () => {
    storeMonths({});
    await listReconciliations("uid-1", "2025-12", "2026-11");
    expect([
      ref.mock.calls[0],
      startAt.mock.calls[0],
      endAt.mock.calls[0],
    ]).toEqual([["users/uid-1/reconciliations"], ["2025-12"], ["2026-11"]]);
  });

  it("returns nothing when no month has a record", async () => {
    storeMonths({});
    expect(await listReconciliations("uid-1", "2025-12", "2026-11")).toEqual(
      [],
    );
  });

  it("returns the stored months, skipping a malformed one", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const october = makeReconciliation({ month: "2026-10" });
    storeMonths({
      "2026-09": { alreadyInvestedThisMonth: "not a number" },
      "2026-10": toStoredReconciliation(october),
    });
    expect(await listReconciliations("uid-1", "2025-12", "2026-11")).toEqual([
      october,
    ]);
  });
});

describe("listOpenMonths", () => {
  function storeMonths(records: Record<string, unknown>) {
    get.mockResolvedValue({
      exists: () => Object.keys(records).length > 0,
      val: () => records,
    });
  }

  it("returns nothing when no month has a record", async () => {
    storeMonths({});
    expect(await listOpenMonths("uid-1")).toEqual([]);
  });

  it("returns a month with no snapshot", async () => {
    storeMonths({
      "2026-10": toStoredReconciliation(
        makeReconciliation({ month: "2026-10" }),
      ),
    });
    expect((await listOpenMonths("uid-1")).map((m) => m.month)).toEqual([
      "2026-10",
    ]);
  });

  it("skips a month that has closed", async () => {
    storeMonths({
      "2026-10": toStoredReconciliation(
        makeReconciliation({ closed: makeClosedMonth(), month: "2026-10" }),
      ),
    });
    expect(await listOpenMonths("uid-1")).toEqual([]);
  });

  it("skips a month whose snapshot can't be read", async () => {
    storeMonths({
      "2026-10": {
        ...toStoredReconciliation(makeReconciliation({ month: "2026-10" })),
        closed: { closedAt: "not a time" },
      },
    });
    expect(await listOpenMonths("uid-1")).toEqual([]);
  });

  it("skips a malformed month, so it is never closed over", async () => {
    storeMonths({ "2026-10": { accountBalances: "oops" } });
    expect(await listOpenMonths("uid-1")).toEqual([]);
  });
});

describe("writeClosedMonth", () => {
  type Update = (current: unknown) => unknown;

  async function runUpdate(current: unknown): Promise<unknown> {
    await writeClosedMonth("uid-1", "2026-10", makeClosedMonth());
    const update = transaction.mock.lastCall?.[0] as Update;
    return update(current);
  }

  it("writes to the month's snapshot", async () => {
    await writeClosedMonth("uid-1", "2026-10", makeClosedMonth());
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliations/2026-10");
  });

  it("writes the snapshot when there is none", async () => {
    expect(await runUpdate(null)).toEqual(
      closedMonthToFirebase(makeClosedMonth()),
    );
  });

  it("never replaces a snapshot already there", async () => {
    expect(await runUpdate({ closedAt: "2026-11-01T12:00:00.000Z" })).toBe(
      undefined,
    );
  });
});
