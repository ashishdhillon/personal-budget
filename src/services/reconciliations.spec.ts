import { afterEach, describe, expect, it, vi } from "vitest";

import { makeReconciliation } from "@/lib/reconciliation/fixtures";
import {
  getReconciliation,
  patchReconciliation,
} from "@/services/reconciliations";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  vi.clearAllMocks();
});

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status });
}

describe("getReconciliation", () => {
  it("requests the month's reconciliation", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ reconciliation: null }));
    await getReconciliation("2026-11");
    expect(fetchMock).toHaveBeenCalledWith("/api/reconciliations/2026-11");
  });

  it("returns null when nothing has been entered", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ reconciliation: null }));
    expect(await getReconciliation("2026-11")).toBeNull();
  });

  it("returns the inputs with their update time as a date", async () => {
    const reconciliation = makeReconciliation();
    fetchMock.mockResolvedValue(jsonResponse({ outcome: {}, reconciliation }));
    expect(await getReconciliation("2026-11")).toEqual(reconciliation);
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 500));
    await expect(getReconciliation("2026-11")).rejects.toThrow("500");
  });
});

describe("patchReconciliation", () => {
  const updatedAt = "2026-10-31T18:00:00.000Z";

  it("sends the changed inputs to the month's endpoint", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ updatedAt }));
    await patchReconciliation("2026-10", { accountBalances: { a1: null } });
    expect(fetchMock).toHaveBeenCalledWith("/api/reconciliations/2026-10", {
      body: JSON.stringify({ accountBalances: { a1: null } }),
      headers: { "Content-Type": "application/json" },
      keepalive: false,
      method: "PATCH",
    });
  });

  it("asks for a request that outlives the page", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ updatedAt }));
    await patchReconciliation("2026-10", {}, { keepalive: true });
    const [, request] = fetchMock.mock.lastCall as [
      string,
      { keepalive: boolean },
    ];
    expect(request.keepalive).toBe(true);
  });

  it("returns the update time as a date", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ updatedAt }));
    expect(await patchReconciliation("2026-10", {})).toEqual(
      new Date(updatedAt),
    );
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 400));
    await expect(patchReconciliation("2026-10", {})).rejects.toThrow("400");
  });
});
