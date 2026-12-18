import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/data/close-months", () => ({ closeEndedMonths: vi.fn() }));
vi.mock("@/server/data/reconciliation-setup", () => ({
  getReconciliationSetup: vi.fn(),
}));
vi.mock("@/server/data/reconciliations", () => ({
  listReconciliations: vi.fn(),
}));

import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";
import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import { closeEndedMonths } from "@/server/data/close-months";
import { readExpenseHistory } from "@/server/data/expense-history";
import { getReconciliationSetup } from "@/server/data/reconciliation-setup";
import { listReconciliations } from "@/server/data/reconciliations";

const NOW = new Date("2026-12-16T09:00:00.000Z");

const electric = {
  id: "electric",
  name: "Electric",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 95,
};

beforeEach(() => {
  vi.resetAllMocks();
  vi.mocked(getReconciliationSetup).mockResolvedValue({
    accounts: [],
    cards: [],
    expenses: [electric],
  });
  vi.mocked(listReconciliations).mockResolvedValue([
    makeReconciliation({
      expenseAmounts: { electric: 118 },
      month: "2026-11",
    }),
  ]);
});

describe("readExpenseHistory", () => {
  it("returns the expense with its months", async () => {
    const read = await readExpenseHistory("uid-1", "electric", "2026-11", NOW);
    expect([read?.expense, read?.months[0]]).toEqual([
      electric,
      { amount: 118, estimated: false, month: "2026-11" },
    ]);
  });

  it("reads the caller's 12 months ending with the last", async () => {
    await readExpenseHistory("uid-1", "electric", "2026-11", NOW);
    expect(listReconciliations).toHaveBeenCalledWith(
      "uid-1",
      "2025-12",
      "2026-11",
    );
  });

  it("closes the ended months before reading them", async () => {
    await readExpenseHistory("uid-1", "electric", "2026-11", NOW);
    const [closed] = vi.mocked(closeEndedMonths).mock.invocationCallOrder;
    const [read] = vi.mocked(listReconciliations).mock.invocationCallOrder;
    expect(closed).toBeLessThan(read ?? 0);
  });

  it("returns nothing for an expense that doesn't exist", async () => {
    expect(
      await readExpenseHistory("uid-1", "gone", "2026-11", NOW),
    ).toBeUndefined();
  });
});
