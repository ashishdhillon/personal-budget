import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reportUnreadableRecord,
  UNREADABLE_RECORDS_HEADER,
  unreadableRecordsHeader,
} from "@/lib/firebase/unreadable-records";
import { withUnreadableRecordsHeader } from "@/server/http/unreadable-records-header";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
});

async function readingBadRecords(...keys: string[]): Promise<Response> {
  return withUnreadableRecordsHeader("uid-1", async () => {
    await Promise.resolve();
    for (const key of keys) reportUnreadableRecord(key, new Error("bad"));
    return Response.json({ items: [] }, { status: 201 });
  });
}

describe("withUnreadableRecordsHeader", () => {
  it("names the records the request couldn't read", async () => {
    const response = await readingBadRecords("ledger-1", "ledger-2");
    expect(response.headers.get(UNREADABLE_RECORDS_HEADER)).toBe(
      unreadableRecordsHeader(new Set(["ledger-1", "ledger-2"])),
    );
  });

  it("adds no header when every record read", async () => {
    const response = await readingBadRecords();
    expect(response.headers.get(UNREADABLE_RECORDS_HEADER)).toBeNull();
  });

  it("keeps the response's status", async () => {
    const response = await readingBadRecords("ledger-1");
    expect(response.status).toBe(201);
  });

  it("keeps the response's body", async () => {
    const response = await readingBadRecords("ledger-1");
    expect(await response.json()).toEqual({ items: [] });
  });

  it("can name a key that isn't ASCII", async () => {
    const response = await readingBadRecords("bücher-ledger");
    expect(response.headers.get(UNREADABLE_RECORDS_HEADER)).not.toBeNull();
  });
});
