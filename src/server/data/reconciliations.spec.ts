import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  makeReconciliation,
  toStoredReconciliation,
} from "@/lib/reconciliation/fixtures";
import {
  getReconciliation,
  listHoldingSnapshots,
  patchReconciliation,
} from "@/server/data/reconciliations";

const get = vi.fn();
const update = vi.fn();
const ref = vi.fn();

beforeEach(() => {
  ref.mockReturnValue({ get, update });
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
  it("reads it as blank", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({ alreadyInvestedThisMonth: "not a number" }),
    });
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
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
