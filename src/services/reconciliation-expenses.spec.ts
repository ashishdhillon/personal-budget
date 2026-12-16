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

import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import {
  createReconciliationExpense,
  deleteReconciliationExpense,
  getReconciliationExpenses,
  updateReconciliationExpense,
} from "@/services/reconciliation-expenses";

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

describe("getReconciliationExpenses", () => {
  it("requests the caller's expenses from the API", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValue(new Response(JSON.stringify({ expenses: [] })));
    vi.stubGlobal("fetch", fetchMock);
    await getReconciliationExpenses();
    expect(fetchMock).toHaveBeenCalledWith("/api/reconciliation-expenses");
  });

  it("returns the expenses from the response", async () => {
    const expenses = [
      {
        id: "expense-1",
        name: "Rent",
        type: ReconciliationExpenseType.StatementBalance,
        typicalAmount: 1800,
      },
    ];
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response(JSON.stringify({ expenses }))),
    );
    expect(await getReconciliationExpenses()).toEqual(expenses);
  });

  it("throws when the request fails", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(new Response("", { status: 401 })),
    );
    await expect(getReconciliationExpenses()).rejects.toThrow("401");
  });
});

describe("createReconciliationExpense", () => {
  it("pushes to firebase and returns the new expense", async () => {
    const newRef = { key: "expense-new", type: "new-ref" };
    vi.mocked(push).mockReturnValue(newRef as never);
    vi.mocked(set).mockResolvedValue(undefined);

    const result = await createReconciliationExpense("uid-1", {
      name: "Internet",
      type: ReconciliationExpenseType.RunningBalance,
      typicalAmount: 80,
    });

    expect(push).toHaveBeenCalledWith(mockRef);
    expect(result.id).toBe("expense-new");
    expect(result.name).toBe("Internet");
  });

  it("throws when the new ref has no key", async () => {
    vi.mocked(push).mockReturnValue({ key: null } as never);
    await expect(
      createReconciliationExpense("uid-1", {
        name: "Internet",
        type: ReconciliationExpenseType.RunningBalance,
        typicalAmount: 80,
      }),
    ).rejects.toThrow("Failed to generate reconciliation expense key");
  });
});

describe("updateReconciliationExpense", () => {
  it("calls update with the partial fields", async () => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateReconciliationExpense("uid-1", "expense-1", {
      typicalAmount: 90,
    });
    expect(update).toHaveBeenCalledWith(mockRef, { typicalAmount: 90 });
  });
});

describe("updateReconciliationExpense — fixed amount", () => {
  it.each([true, false])("stores isFixed as %s", async (isFixed) => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateReconciliationExpense("uid-1", "expense-1", { isFixed });
    expect(update).toHaveBeenCalledWith(mockRef, { isFixed });
  });
});

describe("updateReconciliationExpense — card", () => {
  it.each([
    ["sets", "rewards", "rewards"],
    ["clears", undefined, null],
  ])("%s the card", async (_name, cardId, stored) => {
    vi.mocked(update).mockResolvedValue(undefined);
    await updateReconciliationExpense("uid-1", "expense-1", { cardId });
    expect(update).toHaveBeenCalledWith(mockRef, { cardId: stored });
  });
});

describe("deleteReconciliationExpense", () => {
  it("calls remove on the expense ref", async () => {
    vi.mocked(remove).mockResolvedValue(undefined);
    await deleteReconciliationExpense("uid-1", "expense-1");
    expect(remove).toHaveBeenCalledWith(mockRef);
  });
});
