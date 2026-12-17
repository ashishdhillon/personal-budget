import { afterEach, describe, expect, it, vi } from "vitest";

import { parseCollection } from "@/lib/firebase/schema/parse-collection";

const { reportUnreadableRecord } = vi.hoisted(() => ({
  reportUnreadableRecord: vi.fn(),
}));

vi.mock("@/lib/firebase/schema/unreadable-records", () => ({
  reportUnreadableRecord,
}));

interface Widget {
  id: string;
  size: number;
}

function makeWidget(id: string, entry: unknown): Widget {
  const record = entry as { size?: unknown };
  if (typeof record.size !== "number") {
    throw new Error(`invalid size for ${id}`);
  }
  return { id, size: record.size };
}

describe("parseCollection", () => {
  afterEach(() => {
    reportUnreadableRecord.mockReset();
  });

  it("converts every valid record to a domain object", () => {
    const result = parseCollection(
      { a: { size: 3 }, b: { size: 7 } },
      makeWidget,
    );
    expect(result).toEqual([
      { id: "a", size: 3 },
      { id: "b", size: 7 },
    ]);
  });

  it("skips a record whose converter throws and keeps the valid ones", () => {
    const result = parseCollection(
      { good: { size: 5 }, bad: { size: "oops" } },
      makeWidget,
    );
    expect(result).toEqual([{ id: "good", size: 5 }]);
  });

  it("reports the skipped record by its key", () => {
    parseCollection({ bad: { size: "oops" } }, makeWidget);
    expect(reportUnreadableRecord).toHaveBeenCalledWith(
      "bad",
      expect.any(Error),
    );
  });

  it("reports nothing when every record reads", () => {
    parseCollection({ good: { size: 5 } }, makeWidget);
    expect(reportUnreadableRecord).not.toHaveBeenCalled();
  });
});
