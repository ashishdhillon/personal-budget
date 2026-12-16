import { afterEach, describe, expect, it, vi } from "vitest";

import {
  makeReconciliation,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";
import {
  getReconciliation,
  ReconciliationConflictError,
  saveReconciliation,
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
    fetchMock.mockResolvedValue(jsonResponse({}, 404));
    await getReconciliation("2026-11");
    expect(fetchMock).toHaveBeenCalledWith("/api/reconciliations/2026-11");
  });

  it("returns undefined when the month was never saved", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 404));
    expect(await getReconciliation("2026-11")).toBeUndefined();
  });

  it("returns the saved reconciliation with its save time as a date", async () => {
    const reconciliation = makeReconciliation();
    fetchMock.mockResolvedValue(jsonResponse({ reconciliation }));
    expect(await getReconciliation("2026-11")).toEqual(reconciliation);
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 500));
    await expect(getReconciliation("2026-11")).rejects.toThrow("500");
  });
});

describe("saveReconciliation", () => {
  it("puts the entries to the month's endpoint", async () => {
    const input = makeSaveReconciliationInput();
    fetchMock.mockResolvedValue(
      jsonResponse({ reconciliation: makeReconciliation() }),
    );
    await saveReconciliation(
      "2026-10",
      input,
      new Date("2026-10-31T18:00:00.000Z"),
    );
    expect(fetchMock).toHaveBeenCalledWith("/api/reconciliations/2026-10", {
      body: JSON.stringify({
        ...input,
        replacesSavedAt: "2026-10-31T18:00:00.000Z",
      }),
      headers: { "Content-Type": "application/json" },
      method: "PUT",
    });
  });

  it("returns the saved reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-10" });
    fetchMock.mockResolvedValue(jsonResponse({ reconciliation }));
    expect(
      await saveReconciliation(
        "2026-10",
        makeSaveReconciliationInput(),
        undefined,
      ),
    ).toEqual(reconciliation);
  });

  it("says when the month was never saved", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ reconciliation: makeReconciliation() }),
    );
    await saveReconciliation(
      "2026-10",
      makeSaveReconciliationInput(),
      undefined,
    );
    const [, request] = fetchMock.mock.lastCall as [string, { body: string }];
    expect(JSON.parse(request.body)).toHaveProperty("replacesSavedAt", null);
  });

  it("throws a conflict when the month was saved again meanwhile", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 409));
    await expect(
      saveReconciliation("2026-10", makeSaveReconciliationInput(), undefined),
    ).rejects.toThrow(ReconciliationConflictError);
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(jsonResponse({}, 400));
    await expect(
      saveReconciliation("2026-10", makeSaveReconciliationInput(), undefined),
    ).rejects.toThrow("400");
  });
});
