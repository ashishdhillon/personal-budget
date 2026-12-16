import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createLedger, getLedgers, updateLedger } from "@/services/ledgers";

const fetchMock = vi.fn();

function respondWith(ledgers: unknown[]) {
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ ledgers }), { status: 200 }),
  );
}

function respondWithCreated(ledger: unknown) {
  fetchMock.mockResolvedValue(
    new Response(JSON.stringify({ ledger }), { status: 201 }),
  );
}

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

describe("getLedgers", () => {
  it("passes lastActivity's calendar day through", async () => {
    respondWith([
      {
        id: "ledger-a",
        name: "Groceries",
        lastActivity: { date: "2026-12-03", amount: -42 },
      },
    ]);
    const [ledger] = await getLedgers();
    expect(ledger?.lastActivity).toEqual({
      date: "2026-12-03",
      amount: -42,
    });
  });

  it("uses the balances from the response", async () => {
    respondWith([
      {
        id: "ledger-a",
        name: "Groceries",
        cashBalance: 300,
        investmentBalance: 200,
      },
    ]);
    const [ledger] = await getLedgers();
    expect([ledger?.cashBalance, ledger?.investmentBalance]).toEqual([
      300, 200,
    ]);
  });

  it("leaves lastActivity undefined for a ledger with no activity", async () => {
    respondWith([
      {
        id: "ledger-a",
        name: "Groceries",
        cashBalance: 0,
        investmentBalance: 0,
      },
    ]);
    const [ledger] = await getLedgers();
    expect(ledger?.lastActivity).toBeUndefined();
  });
});

describe("createLedger", () => {
  it("gives a just-created ledger zero balances", async () => {
    respondWithCreated({ id: "ledger-new", name: "Travel", cashCap: 500 });
    const ledger = await createLedger({ name: "Travel", cashCap: 500 });
    expect([ledger.cashBalance, ledger.investmentBalance]).toEqual([0, 0]);
  });
});

describe("updateLedger", () => {
  beforeEach(() => {
    // 18:00 on Mar 5 in the test's local zone.
    vi.useFakeTimers({ now: new Date(2026, 2, 5, 18) });
    respondWithCreated({ id: "ledger-1", name: "Savings", cashCap: 500 });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("sends the local today as the day a new cash cap applies from", async () => {
    await updateLedger("ledger-1", { cashCap: 500 });
    const init = fetchMock.mock.calls[0]?.[1] as { body: string };
    expect(JSON.parse(init.body)).toEqual({
      cashCap: 500,
      changedOn: "2026-03-05",
    });
  });

  it("sends no change day with a name-only edit", async () => {
    await updateLedger("ledger-1", { name: "Renamed" });
    const init = fetchMock.mock.calls[0]?.[1] as { body: string };
    expect(JSON.parse(init.body)).toEqual({ name: "Renamed" });
  });
});
