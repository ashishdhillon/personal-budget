import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createLedger, getLedgers } from "@/services/ledgers";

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
  it("parses lastActivity's ISO date into a Date", async () => {
    respondWith([
      {
        id: "ledger-a",
        name: "Groceries",
        lastActivity: { date: "2026-12-03T00:00:00.000Z", amount: -42 },
      },
    ]);
    const [ledger] = await getLedgers();
    expect(ledger?.lastActivity).toEqual({
      date: new Date("2026-12-03T00:00:00.000Z"),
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
