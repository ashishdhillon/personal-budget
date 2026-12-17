// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getUnreadableRecordCount,
  noteUnreadableRecords,
  reportUnreadableRecord,
  resetUnreadableRecords,
  setUnreadableRecordsUser,
  subscribeUnreadableRecords,
} from "@/lib/firebase/schema/unreadable-records";

const { captureException, setUser } = vi.hoisted(() => ({
  captureException: vi.fn(),
  setUser: vi.fn(),
}));

vi.mock("@sentry/nextjs", () => ({ captureException, setUser }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  resetUnreadableRecords();
  captureException.mockReset();
  setUser.mockReset();
  vi.restoreAllMocks();
});

describe("reportUnreadableRecord in the browser", () => {
  it("reports the record's key and error to Sentry", () => {
    const error = new Error("bad shape");
    reportUnreadableRecord("expense-1", error);
    expect(captureException).toHaveBeenCalledWith(error, {
      extra: { recordKey: "expense-1" },
      tags: { dataIssue: "unreadable-record" },
    });
  });

  it("reports a record once however often it is read", () => {
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    expect(captureException).toHaveBeenCalledOnce();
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

describe("noteUnreadableRecords", () => {
  it("counts the keys the server named", () => {
    reportUnreadableRecord("expense-1", new Error("bad shape"));
    noteUnreadableRecords(JSON.stringify(["expense-1", "ledger-2"]));
    expect(getUnreadableRecordCount()).toBe(2);
  });

  it("does not report them to Sentry again", () => {
    noteUnreadableRecords(JSON.stringify(["ledger-2"]));
    expect(captureException).not.toHaveBeenCalled();
  });

  it("ignores a malformed header", () => {
    noteUnreadableRecords("not json");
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

  it("names the user in Sentry", () => {
    setUnreadableRecordsUser("user-d");
    expect(setUser).toHaveBeenCalledWith({ id: "user-d" });
  });
});
