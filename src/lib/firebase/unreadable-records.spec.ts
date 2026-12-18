// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getUnreadableRecordCount,
  MAX_NAMED_KEYS,
  noteUnreadableRecords,
  reportUnreadableRecord,
  resetUnreadableRecords,
  setUnreadableRecordsUser,
  subscribeUnreadableRecords,
  unreadableRecordsGeneration,
  unreadableRecordsHeader,
} from "@/lib/firebase/unreadable-records";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@sentry/nextjs", () => ({ captureException }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  resetUnreadableRecords();
  captureException.mockReset();
  vi.restoreAllMocks();
});

function headerFor(...keys: string[]): string {
  return unreadableRecordsHeader(new Set(keys));
}

describe("reportUnreadableRecord in the browser", () => {
  it("reports the record's key and error to Sentry, grouped as one issue", () => {
    const error = new Error("bad shape");
    reportUnreadableRecord("expense-1", error);
    expect(captureException).toHaveBeenCalledWith(
      expect.objectContaining({ stack: error.stack }),
      {
        extra: { recordCount: 1, recordKeys: ["expense-1"] },
        fingerprint: ["unreadable-record"],
        tags: { dataIssue: "unreadable-record" },
      },
    );
  });

  it("reports a record once however often it is read", () => {
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    expect(captureException).toHaveBeenCalledOnce();
  });

  it("stops sending events after 20 records in a session", () => {
    for (let index = 0; index < 25; index += 1) {
      reportUnreadableRecord(`expense-${String(index)}`, new Error("bad"));
    }
    expect(captureException).toHaveBeenCalledTimes(20);
  });

  it("still counts records past that limit", () => {
    for (let index = 0; index < 25; index += 1) {
      reportUnreadableRecord(`expense-${String(index)}`, new Error("bad"));
    }
    expect(getUnreadableRecordCount()).toBe(25);
  });

  it("counts each distinct unreadable record", () => {
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    reportUnreadableRecord("account-7", new Error("bad shape"));
    expect(getUnreadableRecordCount()).toBe(2);
  });

  it("tells subscribers when a new record is reported", () => {
    const listener = vi.fn();
    const unsubscribe = subscribeUnreadableRecords(listener);
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    unsubscribe();
    reportUnreadableRecord("account-7", new Error("bad shape"));
    expect(listener).toHaveBeenCalledOnce();
  });
});

describe("unreadableRecordsHeader", () => {
  it("names at most MAX_NAMED_KEYS keys", () => {
    const keys = Array.from(
      { length: 80 },
      (_, index) => `key-${String(index)}`,
    );
    const parsed = JSON.parse(decodeURIComponent(headerFor(...keys))) as {
      keys: string[];
    };
    expect(parsed.keys).toHaveLength(MAX_NAMED_KEYS);
  });

  it("encodes any key as header-safe text", () => {
    expect(headerFor("bücher-ledger")).toMatch(/^[\x21-\x7e]+$/);
  });
});

describe("noteUnreadableRecords", () => {
  it("counts the keys the server named", () => {
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    noteUnreadableRecords(
      headerFor("expense-1", "ledger-2"),
      unreadableRecordsGeneration(),
    );
    expect(getUnreadableRecordCount()).toBe(2);
  });

  it("counts records past the keys the header names", () => {
    const keys = Array.from(
      { length: 80 },
      (_, index) => `key-${String(index)}`,
    );
    noteUnreadableRecords(headerFor(...keys), unreadableRecordsGeneration());
    expect(getUnreadableRecordCount()).toBe(80);
  });

  it("reads a key with non-ASCII characters", () => {
    noteUnreadableRecords(
      headerFor("bücher-ledger"),
      unreadableRecordsGeneration(),
    );
    expect(getUnreadableRecordCount()).toBe(1);
  });

  it("counts a record the browser also read only once, past the named keys", () => {
    const keys = Array.from(
      { length: 80 },
      (_, index) => `key-${String(index)}`,
    );
    noteUnreadableRecords(headerFor(...keys), unreadableRecordsGeneration());
    for (const key of keys) reportUnreadableRecord(key, new Error("bad"));
    expect(getUnreadableRecordCount()).toBe(80);
  });

  it("does not report them to Sentry again", () => {
    noteUnreadableRecords(headerFor("ledger-2"), unreadableRecordsGeneration());
    expect(captureException).not.toHaveBeenCalled();
  });

  it("keeps the browser from reporting a record the server named", () => {
    noteUnreadableRecords(headerFor("ledger-3"), unreadableRecordsGeneration());
    reportUnreadableRecord("ledger-3", new Error("bad"));
    expect(captureException).not.toHaveBeenCalled();
  });

  it("leaves the browser's own event limit untouched", () => {
    const keys = Array.from({ length: 20 }, (_, i) => `ledger-${String(i)}`);
    noteUnreadableRecords(headerFor(...keys), unreadableRecordsGeneration());
    reportUnreadableRecord("annuity-1", new Error("bad"));
    expect(captureException).toHaveBeenCalledOnce();
  });

  it("ignores a response to a request sent before the count was reset", () => {
    const sentAt = unreadableRecordsGeneration();
    resetUnreadableRecords();
    noteUnreadableRecords(headerFor("ledger-2"), sentAt);
    expect(getUnreadableRecordCount()).toBe(0);
  });

  it("ignores a malformed header", () => {
    noteUnreadableRecords("not json", unreadableRecordsGeneration());
    expect(getUnreadableRecordCount()).toBe(0);
  });
});

describe("setUnreadableRecordsUser", () => {
  it("clears the count when another user signs in", () => {
    setUnreadableRecordsUser("user-a");
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    setUnreadableRecordsUser("user-b");
    expect(getUnreadableRecordCount()).toBe(0);
  });

  it("keeps the count while the same user stays signed in", () => {
    setUnreadableRecordsUser("user-c");
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    setUnreadableRecordsUser("user-c");
    expect(getUnreadableRecordCount()).toBe(1);
  });

  it("keeps the count when the same user signs out and back in", () => {
    setUnreadableRecordsUser("user-e");
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    setUnreadableRecordsUser(undefined);
    setUnreadableRecordsUser("user-e");
    expect(getUnreadableRecordCount()).toBe(1);
  });

  it("names the user in the records' Sentry events", () => {
    setUnreadableRecordsUser("user-d");
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    expect(captureException).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ user: { id: "user-d" } }),
    );
  });
});
