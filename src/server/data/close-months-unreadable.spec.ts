import { beforeEach, describe, expect, it, vi } from "vitest";

// Mocks only the Admin SDK, so each record goes through the real reads a month
// closes from: one that stopped reporting a bad record would let it close.
const { fake } = vi.hoisted(() => {
  const data: Record<string, unknown> = {};
  return { fake: { data, write: vi.fn() } };
});

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));
vi.mock("@/lib/firebase/admin", () => {
  const makeRef = (path: string) => ({
    child: (segment: string) => makeRef(`${path}/${segment}`),
    get: () => {
      const value = path
        .split("/")
        .slice(2)
        .reduce<unknown>(
          (node, key) => (node as Record<string, unknown> | undefined)?.[key],
          fake.data,
        );
      return Promise.resolve({
        exists: () => value !== undefined,
        val: () => value ?? null,
      });
    },
    transaction: () => {
      fake.write(path);
      return Promise.resolve();
    },
  });
  return { getAdminDatabase: () => ({ ref: makeRef }) };
});

import { closeEndedMonths } from "@/server/data/close-months";
import { collectUnreadableRecords } from "@/server/unreadable-records-scope";

const NOW = new Date("2026-12-05T12:00:00.000Z");

const deposit = {
  amount: 100,
  createdAt: "2026-11-02T00:00:00.000Z",
  date: "2026-11-02",
  description: "Paycheck",
  order: "V",
  type: "deposit",
};

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
  fake.write.mockReset();
  fake.data = {
    budgetLedgers: { "ledger-1": { name: "Car" } },
    budgetLedgerTransactions: { "ledger-1": { "tx-1": deposit } },
    creditCards: { "card-1": { name: "Rewards Card" } },
    investmentAccounts: { "fund-1": { name: "Fund", targetPercent: 100 } },
    reconciliationAccounts: {
      "account-1": { name: "Checking", tier: "short-term" },
    },
    reconciliationExpenses: {
      "expense-1": {
        name: "Rent",
        type: "statement-balance",
        typicalAmount: 5,
      },
    },
    reconciliations: { "2026-11": { accountBalances: { "account-1": 1 } } },
    settings: { reconciliationPosture: "aggressive" },
  };
});

async function closeMonths(): Promise<string[]> {
  const { keys } = await collectUnreadableRecords("uid-1", () =>
    closeEndedMonths("uid-1", NOW),
  );
  return [...keys];
}

describe("closeEndedMonths over stored records", () => {
  it("closes an ended month when every record can be read", async () => {
    await closeMonths();
    expect(fake.write).toHaveBeenCalledExactlyOnceWith(
      "users/uid-1/reconciliations/2026-11/closed",
    );
  });

  describe.each([
    ["account", "reconciliationAccounts", { "account-1": { name: 1 } }],
    ["card", "creditCards", { "card-1": { name: 1 } }],
    [
      "expense",
      "reconciliationExpenses",
      { "expense-1": { name: "Rent", typicalAmount: "5" } },
    ],
    ["holding", "investmentAccounts", { "fund-1": { name: 1 } }],
    ["ledger", "budgetLedgers", { "ledger-1": { name: 1 } }],
    ["posture", "settings", { reconciliationPosture: "reckless" }],
    [
      "transaction",
      "budgetLedgerTransactions",
      { "ledger-1": { "tx-1": { ...deposit, amount: "100" } } },
    ],
    [
      "ledger's transactions",
      "budgetLedgerTransactions",
      { "ledger-1": "not a list" },
    ],
    ["posture of the wrong type", "settings", { reconciliationPosture: 3 }],
    ["collection of accounts", "reconciliationAccounts", 5],
    ["collection of cards", "creditCards", true],
    ["collection of expenses", "reconciliationExpenses", "none"],
    ["collection of holdings", "investmentAccounts", 5],
    ["collection of ledgers", "budgetLedgers", true],
    ["collection of transactions", "budgetLedgerTransactions", "none"],
  ])("with an unreadable %s", (_name, path, value) => {
    beforeEach(() => {
      fake.data[path] = value;
    });

    it("leaves the month open", async () => {
      await closeMonths();
      expect(fake.write).not.toHaveBeenCalled();
    });

    it("names it in the request", async () => {
      expect(await closeMonths()).toHaveLength(1);
    });
  });
});
