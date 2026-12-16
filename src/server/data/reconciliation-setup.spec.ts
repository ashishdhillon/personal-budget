import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { getReconciliationSetup } from "@/server/data/reconciliation-setup";

let stored: Record<string, unknown> = {};

beforeEach(() => {
  stored = {};
  const makeRef = (path: string) => ({
    child: (segment: string) => makeRef(`${path}/${segment}`),
    get: () => {
      const value = stored[path];
      return Promise.resolve({
        exists: () => value !== undefined,
        val: () => value ?? null,
      });
    },
  });
  vi.mocked(getAdminDatabase).mockReturnValue({
    ref: (path: string) => makeRef(path),
  } as never);
});

describe("getReconciliationSetup", () => {
  it("returns empty lists when nothing is stored", async () => {
    expect(await getReconciliationSetup("uid-1")).toEqual({
      accounts: [],
      cards: [],
      expenses: [],
    });
  });

  it("returns the stored cash accounts", async () => {
    stored["users/uid-1/reconciliationAccounts"] = {
      checking: { name: "Checking", targetFloat: 1000, tier: "short-term" },
    };
    const { accounts } = await getReconciliationSetup("uid-1");
    expect(accounts).toMatchObject([{ id: "checking", targetFloat: 1000 }]);
  });

  it("returns the stored cards", async () => {
    stored["users/uid-1/creditCards"] = { rewards: { name: "Rewards Card" } };
    const { cards } = await getReconciliationSetup("uid-1");
    expect(cards).toMatchObject([{ id: "rewards", name: "Rewards Card" }]);
  });

  it("returns a stored expense with the card it is charged to", async () => {
    stored["users/uid-1/creditCards"] = { rewards: { name: "Rewards Card" } };
    stored["users/uid-1/reconciliationExpenses"] = {
      rent: {
        cardId: "rewards",
        name: "Rent",
        type: "statement-balance",
        typicalAmount: 1500,
      },
    };
    const { expenses } = await getReconciliationSetup("uid-1");
    expect(expenses).toMatchObject([
      { cardId: "rewards", id: "rent", typicalAmount: 1500 },
    ]);
  });

  it("treats an expense charged to a deleted card as paid from cash", async () => {
    stored["users/uid-1/reconciliationExpenses"] = {
      rent: {
        cardId: "gone",
        name: "Rent",
        type: "statement-balance",
        typicalAmount: 1500,
      },
    };
    const { expenses } = await getReconciliationSetup("uid-1");
    expect(expenses.map(({ cardId }) => cardId)).toEqual([undefined]);
  });
});
