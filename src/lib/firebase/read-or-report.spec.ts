import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/unreadable-records", () => ({
  reportUnreadableRecord: vi.fn(),
}));

import { readOrReport } from "@/lib/firebase/read-or-report";
import { reportUnreadableRecord } from "@/lib/firebase/unreadable-records";

const error = new Error("bad");

function failToConvert(): string {
  throw error;
}

afterEach(() => {
  vi.clearAllMocks();
});

describe("readOrReport", () => {
  it("returns the converted record", () => {
    expect(readOrReport("goal-1", () => "Trip")).toBe("Trip");
  });

  it("reports nothing when the record reads", () => {
    readOrReport("goal-1", () => "Trip");
    expect(reportUnreadableRecord).not.toHaveBeenCalled();
  });

  it("returns undefined when the record can't be read", () => {
    const goal: string | undefined = readOrReport("goal-1", failToConvert);
    expect(goal).toBeUndefined();
  });

  it("reports an unreadable record with its key and error", () => {
    readOrReport("goal-1", failToConvert);
    expect(reportUnreadableRecord).toHaveBeenCalledExactlyOnceWith(
      "goal-1",
      error,
    );
  });
});
