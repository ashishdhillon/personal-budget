import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/reconciliations", () => ({
  getReconciliation: vi.fn(),
  saveReconciliation: vi.fn(),
}));

import { GET, PUT } from "@/app/api/reconciliations/[month]/route";
import {
  makeReconciliation,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import {
  getReconciliation,
  saveReconciliation,
} from "@/server/data/reconciliations";

const URL = "http://localhost/api/reconciliations";

function context(month: string) {
  return { params: Promise.resolve({ month }) };
}

function putRequest(month: string, body: unknown): NextRequest {
  return new NextRequest(`${URL}/${month}`, {
    body: typeof body === "string" ? body : JSON.stringify(body),
    method: "PUT",
  });
}

/** A save of a month that was never saved before. */
function makeRequest() {
  return { ...makeSaveReconciliationInput(), replacesSavedAt: null };
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(getReconciliation).mockResolvedValue(undefined);
  vi.mocked(saveReconciliation).mockResolvedValue(makeReconciliation());
});

afterEach(() => {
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

  it("returns 404 when the month was never saved", async () => {
    const response = await GET(
      new NextRequest(`${URL}/2026-11`),
      context("2026-11"),
    );
    expect(response.status).toBe(404);
  });

  it("returns the caller's saved reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-10" });
    vi.mocked(getReconciliation).mockResolvedValue(reconciliation);
    const response = await GET(
      new NextRequest(`${URL}/2026-10`),
      context("2026-10"),
    );
    expect(await response.json()).toEqual(
      JSON.parse(JSON.stringify({ reconciliation })),
    );
  });

  it("reads the caller's record for the month", async () => {
    await GET(new NextRequest(`${URL}/2026-10`), context("2026-10"));
    expect(vi.mocked(getReconciliation).mock.calls).toEqual([
      ["uid-1", "2026-10"],
    ]);
  });
});

describe("PUT /api/reconciliations/[month]", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await PUT(
      putRequest("2026-11", makeRequest()),
      context("2026-11"),
    );
    expect(response.status).toBe(401);
  });

  it("rejects a malformed month", async () => {
    const response = await PUT(
      putRequest("2026-1", makeRequest()),
      context("2026-1"),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a body that is not JSON", async () => {
    const response = await PUT(
      putRequest("2026-11", "not json"),
      context("2026-11"),
    );
    expect(response.status).toBe(400);
  });

  it("rejects a negative amount already invested", async () => {
    const response = await PUT(
      putRequest("2026-11", {
        ...makeRequest(),
        alreadyInvestedThisMonth: -5,
      }),
      context("2026-11"),
    );
    expect(response.status).toBe(400);
  });

  it("rejects an id that is not a valid database key", async () => {
    const response = await PUT(
      putRequest("2026-11", {
        ...makeRequest(),
        accountBalances: { "a/b": 10 },
      }),
      context("2026-11"),
    );
    expect(response.status).toBe(400);
  });

  it("saves the entries for the caller's month", async () => {
    const input = makeSaveReconciliationInput();
    await PUT(
      putRequest("2026-11", {
        ...input,
        replacesSavedAt: "2026-11-30T18:00:00.000Z",
      }),
      context("2026-11"),
    );
    expect(vi.mocked(saveReconciliation).mock.calls).toEqual([
      [
        "uid-1",
        "2026-11",
        input,
        {
          replacesSavedAt: new Date("2026-11-30T18:00:00.000Z"),
          savedAt: expect.any(Date) as Date,
        },
      ],
    ]);
  });

  it("saves entries without a result", async () => {
    const body = { ...makeRequest(), result: undefined };
    const response = await PUT(putRequest("2026-11", body), context("2026-11"));
    expect(response.status).toBe(200);
  });

  it("rejects a body that doesn't say which copy it replaces", async () => {
    const response = await PUT(
      putRequest("2026-11", makeSaveReconciliationInput()),
      context("2026-11"),
    );
    expect(response.status).toBe(400);
  });

  it("returns 409 when the month was saved again meanwhile", async () => {
    vi.mocked(saveReconciliation).mockResolvedValue(undefined);
    const response = await PUT(
      putRequest("2026-11", makeRequest()),
      context("2026-11"),
    );
    expect(response.status).toBe(409);
  });

  it("returns the saved reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-11" });
    vi.mocked(saveReconciliation).mockResolvedValue(reconciliation);
    const response = await PUT(
      putRequest("2026-11", makeRequest()),
      context("2026-11"),
    );
    expect(await response.json()).toEqual(
      JSON.parse(JSON.stringify({ reconciliation })),
    );
  });
});
