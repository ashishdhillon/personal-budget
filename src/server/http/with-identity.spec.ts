import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reportUnreadableRecord,
  UNREADABLE_RECORDS_HEADER,
} from "@/lib/firebase/unreadable-records";
import { withIdentity } from "@/server/http/with-identity";

const { resolveIdentity } = vi.hoisted(() => ({ resolveIdentity: vi.fn() }));

vi.mock("@/server/auth/resolve-identity", () => ({ resolveIdentity }));
vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  resolveIdentity.mockReset();
  vi.restoreAllMocks();
});

const request = new NextRequest("http://test.localhost/api/ledgers");

const readsABadRecord = withIdentity(() => {
  reportUnreadableRecord("ledger-1", new Error("bad"));
  return Response.json({ items: [] });
});

describe("withIdentity", () => {
  it("tells the client about records the handler couldn't read", async () => {
    resolveIdentity.mockResolvedValue({ uid: "uid-1" });
    const response = await readsABadRecord(request, undefined);
    expect(response.headers.get(UNREADABLE_RECORDS_HEADER)).not.toBeNull();
  });

  it("refuses a caller who isn't signed in", async () => {
    resolveIdentity.mockResolvedValue(undefined);
    const response = await readsABadRecord(request, undefined);
    expect(response.status).toBe(401);
  });
});
