import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/close-months", () => ({
  closeEndedMonths: vi.fn(),
}));
vi.mock("@/server/data/derive-month", () => ({
  deriveMonth: vi.fn(),
}));
vi.mock("@/server/data/reconciliations", () => ({
  patchReconciliation: vi.fn(),
}));

import { GET, PATCH } from "@/app/api/reconciliations/[month]/route";
import { Posture } from "@/lib/firebase/schema/investments";
import {
  makeClosedMonth,
  makeReconciliation,
  makeReconciliationResult,
} from "@/lib/reconciliation/fixtures";
import { monthBounds } from "@/lib/reconciliation/ledger-month-figures";
import type { ReconciliationOutcome } from "@/lib/reconciliation/reconciliation-types";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { closeEndedMonths } from "@/server/data/close-months";
import { deriveMonth } from "@/server/data/derive-month";
import { patchReconciliation } from "@/server/data/reconciliations";

const URL = "http://localhost/api/reconciliations";

// November 2026 is still open until 12:00 UTC on December 1st.
const NOW = new Date("2026-11-20T09:00:00.000Z");

const outcome: ReconciliationOutcome = {
  completeness: { isComplete: true, missingAccountIds: [] },
  estimatedExpenseIds: [],
  holdingsNeeded: false,
  missingCardIds: [],
  missingHoldingIds: [],
  result: makeReconciliationResult({ recommendedInvestment: 75 }),
};

function context(month: string) {
  return { params: Promise.resolve({ month }) };
}

function patchRequest(month: string, body: unknown): NextRequest {
  return new NextRequest(`${URL}/${month}`, {
    body: typeof body === "string" ? body : JSON.stringify(body),
    method: "PATCH",
  });
}

function deriveWith(inputs: ReturnType<typeof makeReconciliation> | undefined) {
  vi.mocked(deriveMonth).mockResolvedValue({
    hasCashAccounts: true,
    holdings: [],
    inputs,
    ledgerFigures: [],
    outcome,
    posture: Posture.Balanced,
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  vi.mocked(closeEndedMonths).mockResolvedValue();
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  deriveWith(undefined);
  vi.mocked(patchReconciliation).mockResolvedValue();
});

afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("GET /api/reconciliations/[month]", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await GET(
      new NextRequest(`${URL}/2026-11`),
      context("2026-11"),
    );
    expect(response.status).toBe(401);
  });

  it("rejects a malformed month", async () => {
    const response = await GET(
      new NextRequest(`${URL}/2026-13`),
      context("2026-13"),
    );
    expect(response.status).toBe(400);
  });

  it("derives the caller's month", async () => {
    await GET(new NextRequest(`${URL}/2026-10`), context("2026-10"));
    expect(deriveMonth).toHaveBeenCalledExactlyOnceWith(
      "uid-1",
      "2026-10",
      monthBounds("2026-10"),
      NOW,
    );
  });

  it("returns null inputs for a month with nothing entered", async () => {
    const response = await GET(
      new NextRequest(`${URL}/2026-11`),
      context("2026-11"),
    );
    const body = (await response.json()) as { reconciliation: unknown };
    expect(body.reconciliation).toBeNull();
  });

  it("returns the month's inputs", async () => {
    deriveWith(makeReconciliation({ month: "2026-10" }));
    const response = await GET(
      new NextRequest(`${URL}/2026-10`),
      context("2026-10"),
    );
    const body = (await response.json()) as {
      reconciliation: { holdingBalances: unknown };
    };
    expect(body.reconciliation.holdingBalances).toEqual({ "holding-a": 6650 });
  });

  it("returns the outcome derived from them", async () => {
    const response = await GET(
      new NextRequest(`${URL}/2026-11`),
      context("2026-11"),
    );
    const body = (await response.json()) as {
      outcome: { result: { recommendedInvestment: number } };
    };
    expect(body.outcome.result.recommendedInvestment).toBe(75);
  });

  it.each([
    ["nothing was entered", undefined],
    ["it couldn't close", makeReconciliation({ month: "2026-10" })],
    [
      "its snapshot can't be read",
      { ...makeReconciliation({ month: "2026-10" }), closedUnreadable: true },
    ],
  ] as const)(
    "leaves out the outcome and posture of an ended month when %s",
    async (_name, inputs) => {
      deriveWith(inputs);
      const response = await GET(
        new NextRequest(`${URL}/2026-10`),
        context("2026-10"),
      );
      const body = (await response.json()) as {
        outcome?: unknown;
        posture?: unknown;
      };
      expect([body.outcome, body.posture]).toEqual([undefined, undefined]);
    },
  );

  it("returns the outcome of a month that closed", async () => {
    deriveWith({
      ...makeReconciliation({ month: "2026-10" }),
      closed: makeClosedMonth(),
    });
    const response = await GET(
      new NextRequest(`${URL}/2026-10`),
      context("2026-10"),
    );
    const body = (await response.json()) as {
      outcome: { result: { recommendedInvestment: number } };
    };
    expect(body.outcome.result.recommendedInvestment).toBe(75);
  });

  it("returns the posture the outcome is worked out under", async () => {
    vi.mocked(deriveMonth).mockResolvedValue({
      hasCashAccounts: true,
      holdings: [],
      inputs: undefined,
      ledgerFigures: [],
      outcome,
      posture: Posture.Aggressive,
    });
    const response = await GET(
      new NextRequest(`${URL}/2026-11`),
      context("2026-11"),
    );
    const body = (await response.json()) as { posture: string };
    expect(body.posture).toBe(Posture.Aggressive);
  });

  it("says a month that has ended everywhere has ended", async () => {
    const response = await GET(
      new NextRequest(`${URL}/2026-10`),
      context("2026-10"),
    );
    const body = (await response.json()) as { hasEnded: boolean };
    expect(body.hasEnded).toBe(true);
  });

  it("says the current month hasn't ended", async () => {
    const response = await GET(
      new NextRequest(`${URL}/2026-11`),
      context("2026-11"),
    );
    const body = (await response.json()) as { hasEnded: boolean };
    expect(body.hasEnded).toBe(false);
  });
});

describe("PATCH /api/reconciliations/[month]", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await PATCH(
      patchRequest("2026-11", {}),
      context("2026-11"),
    );
    expect(response.status).toBe(401);
  });

  it("rejects a malformed month", async () => {
    const response = await PATCH(
      patchRequest("2026-13", {}),
      context("2026-13"),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a body that is not JSON", async () => {
    const response = await PATCH(
      patchRequest("2026-11", "{"),
      context("2026-11"),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a field it doesn't know", async () => {
    const response = await PATCH(
      patchRequest("2026-11", { savedAt: "2026-11-30T18:00:00.000Z" }),
      context("2026-11"),
    );
    expect(response.status).toBe(400);
  });

  it("writes the named inputs to the caller's month", async () => {
    await PATCH(
      patchRequest("2026-11", { accountBalances: { a1: 1500 } }),
      context("2026-11"),
    );
    expect(patchReconciliation).toHaveBeenCalledExactlyOnceWith(
      "uid-1",
      "2026-11",
      { accountBalances: { a1: 1500 } },
      expect.any(Date),
    );
  });

  it("returns the update time it stamped", async () => {
    const response = await PATCH(
      patchRequest("2026-11", { holdingBalances: { h1: null } }),
      context("2026-11"),
    );
    const { updatedAt } = (await response.json()) as { updatedAt: string };
    const stamped = vi.mocked(patchReconciliation).mock.calls[0]?.[3];
    expect(updatedAt).toBe(stamped?.toISOString());
  });

  it("refuses a month that has ended everywhere", async () => {
    const response = await PATCH(
      patchRequest("2026-10", { accountBalances: { a1: 1500 } }),
      context("2026-10"),
    );
    expect(response.status).toBe(409);
  });

  it("doesn't write to a month that has ended", async () => {
    await PATCH(
      patchRequest("2026-10", { accountBalances: { a1: 1500 } }),
      context("2026-10"),
    );
    expect(patchReconciliation).not.toHaveBeenCalled();
  });

  it("closes the ended months before refusing", async () => {
    await PATCH(
      patchRequest("2026-10", { accountBalances: { a1: 1500 } }),
      context("2026-10"),
    );
    expect(closeEndedMonths).toHaveBeenCalledExactlyOnceWith("uid-1", NOW);
  });
});
