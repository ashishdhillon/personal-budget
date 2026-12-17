import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  getUnreadableRecordCount,
  reportUnreadableRecord,
  resetUnreadableRecords,
  subscribeUnreadableRecords,
} from "@/lib/firebase/schema/unreadable-records";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@sentry/nextjs", () => ({ captureException }));

describe("reportUnreadableRecord", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
  });

  afterEach(() => {
    resetUnreadableRecords();
    captureException.mockReset();
    vi.restoreAllMocks();
  });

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
