import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

const { captureException } = vi.hoisted(() => ({ captureException: vi.fn() }));

vi.mock("@sentry/nextjs", () => ({ captureException }));

beforeEach(() => {
  vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  captureException.mockReset();
  vi.restoreAllMocks();
});

describe("reportUnreadableRecord on the server outside a request", () => {
  it("reports the record to Sentry at once", () => {
    const error = new Error("bad shape");
    reportUnreadableRecord("ledger-1", error);
    expect(captureException).toHaveBeenCalledWith(
      expect.objectContaining({ stack: error.stack }),
      {
        extra: { recordCount: 1, recordKeys: ["ledger-1"] },
        fingerprint: ["unreadable-record"],
        tags: { dataIssue: "unreadable-record" },
      },
    );
  });
});
