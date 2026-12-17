import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reportUnreadableRecord,
  UNREADABLE_RECORDS_HEADER,
  unreadableRecordsHeader,
} from "@/lib/firebase/unreadable-records";
import {
  collectUnreadableRecords,
  withUnreadableRecordsHeader,
} from "@/server/http/unreadable-records-scope";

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

describe("collectUnreadableRecords", () => {
  it("reports all of a request's records as one event naming the user", async () => {
    const first = new Error("first");
    await collectUnreadableRecords("uid-1", () => {
      reportUnreadableRecord("ledger-1", first);
      reportUnreadableRecord("ledger-2", new Error("second"));
      reportUnreadableRecord("ledger-1", new Error("again"));
    });
    expect(captureException).toHaveBeenCalledExactlyOnceWith(first, {
      extra: { recordCount: 2, recordKeys: ["ledger-1", "ledger-2"] },
      fingerprint: ["unreadable-record"],
      tags: { dataIssue: "unreadable-record" },
      user: { id: "uid-1" },
    });
  });

  it("reports nothing when every record read", async () => {
    await collectUnreadableRecords("uid-1", () => undefined);
    expect(captureException).not.toHaveBeenCalled();
  });

  it("reports the record again for another request", async () => {
    await readingBadRecords("ledger-1");
    await readingBadRecords("ledger-1");
    expect(captureException).toHaveBeenCalledTimes(2);
  });

  it("returns the work's result", async () => {
    const { result } = await collectUnreadableRecords("uid-1", () => 42);
    expect(result).toBe(42);
  });
});
