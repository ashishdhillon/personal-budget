import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/data/close-months", () => ({
  closeEndedMonths: vi.fn(),
}));
vi.mock("@/server/data/live-month", () => ({
  deriveLiveMonth: vi.fn(),
}));

import { Posture } from "@/lib/firebase/schema/investments";
import type { Reconciliation } from "@/lib/firebase/schema/reconciliations";
import {
  makeClosedMonth,
  makeReconciliation,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import { closeEndedMonths } from "@/server/data/close-months";
import { deriveMonth } from "@/server/data/derive-month";
import { deriveLiveMonth } from "@/server/data/live-month";

const NOW = new Date("2026-12-16T09:00:00.000Z");
const BOUNDS = monthBounds("2026-11") ?? { end: "", start: "" };

const liveOutcome = {
  completeness: { isComplete: true, missingAccountIds: [] },
  estimatedExpenseIds: [],
  holdingsNeeded: false,
  missingCardIds: [],
  missingHoldingIds: [],
  result: makeReconciliationResult({ recommendedInvestment: 999 }),
};
const tradeByPosture = {
  [Posture.Aggressive]: 1,
  [Posture.Balanced]: 2,
  [Posture.Conservative]: 3,
};

function liveWith(inputs: Reconciliation | undefined) {
  vi.mocked(deriveLiveMonth).mockResolvedValue({
    hasCashAccounts: true,
    holdings: [],
    inputs,
    ledgerFigures: [],
    outcome: liveOutcome,
    posture: Posture.Aggressive,
    setup: { accounts: [], cards: [], expenses: [] },
    tradeByPosture,
  });
}

beforeEach(() => {
  vi.mocked(closeEndedMonths).mockResolvedValue();
  liveWith(makeReconciliation({ month: "2026-11" }));
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("deriveMonth", () => {
  it("closes the months that have ended first", async () => {
    await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
    expect(closeEndedMonths).toHaveBeenCalledExactlyOnceWith("uid-1", NOW);
  });

  it("works out an open month live", async () => {
    const derived = await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
    expect(derived.outcome).toBe(liveOutcome);
  });

  it("previews each posture for an open month", async () => {
    const derived = await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
    expect(derived.tradeByPosture).toEqual(tradeByPosture);
  });

  describe("a closed month", () => {
    const closed = makeClosedMonth({ posture: Posture.Conservative });

    beforeEach(() => {
      liveWith(makeReconciliation({ closed, month: "2026-11" }));
    });

    it("keeps the outcome it closed with", async () => {
      const derived = await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
      expect(derived.outcome).toBe(closed.outcome);
    });

    it("keeps the posture it closed with", async () => {
      const derived = await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
      expect(derived.posture).toBe(Posture.Conservative);
    });

    it("has no posture preview", async () => {
      const derived = await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
      expect(derived.tradeByPosture).toBeUndefined();
    });
  });

  it("has no posture preview for a closed month it can't read", async () => {
    liveWith(makeReconciliation({ closedUnreadable: true, month: "2026-11" }));
    const derived = await deriveMonth("uid-1", "2026-11", BOUNDS, NOW);
    expect(derived.tradeByPosture).toBeUndefined();
  });
});
