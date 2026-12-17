import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reportUnreadableRecord,
  UNREADABLE_RECORDS_HEADER,
} from "@/lib/firebase/schema/unreadable-records";
import { withUnreadableRecordsHeader } from "@/server/http/unreadable-records-scope";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@sentry/nextjs", () => ({ captureException }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  captureException.mockReset();
  vi.restoreAllMocks();
});

async function readingBadRecords(...keys: string[]): Promise<Response> {
  return withUnreadableRecordsHeader("uid-1", async () => {
    await Promise.resolve();
    for (const key of keys) reportUnreadableRecord(key, new Error("bad"));
    return Response.json({ items: [] }, { status: 200 });
  });
}

describe("withUnreadableRecordsHeader", () => {
  it("names the records the request couldn't read", async () => {
    const response = await readingBadRecords("ledger-1", "ledger-2");
    expect(response.headers.get(UNREADABLE_RECORDS_HEADER)).toBe(
      JSON.stringify(["ledger-1", "ledger-2"]),
    );
  });

  it("adds no header when every record read", async () => {
    const response = await readingBadRecords();
    expect(response.headers.get(UNREADABLE_RECORDS_HEADER)).toBeNull();
  });

  it("keeps the response's body and status", async () => {
    const response = await readingBadRecords("ledger-1");
    expect([response.status, await response.json()]).toEqual([
      200,
      { items: [] },
    ]);
  });

  it("reports a record once per request, naming the user", async () => {
    await readingBadRecords("ledger-1", "ledger-1");
    expect(captureException).toHaveBeenCalledExactlyOnceWith(
      expect.any(Error),
      {
        extra: { recordKey: "ledger-1" },
        tags: { dataIssue: "unreadable-record" },
        user: { id: "uid-1" },
      },
    );
  });

  it("reports the record again for another request", async () => {
    await readingBadRecords("ledger-1");
    await readingBadRecords("ledger-1");
    expect(captureException).toHaveBeenCalledTimes(2);
  });
});
