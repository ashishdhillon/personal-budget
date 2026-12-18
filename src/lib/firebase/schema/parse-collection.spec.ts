import { afterEach, describe, expect, it, vi } from "vitest";

import {
  parseCollection,
  storedCollection,
} from "@/lib/firebase/schema/parse-collection";

const { reportUnreadableRecord } = vi.hoisted(() => ({
  reportUnreadableRecord: vi.fn(),
}));

vi.mock("@/lib/firebase/unreadable-records", () => ({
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

afterEach(() => {
  reportUnreadableRecord.mockReset();
});

describe("parseCollection", () => {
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

describe("storedCollection", () => {
  it("returns a stored collection as it is", () => {
    const widgets = { a: { size: 3 } };
    expect(storedCollection("widgets", widgets)).toBe(widgets);
  });

  it.each([5, true, "ab"])("reads %j as empty", (value) => {
    expect(storedCollection("widgets", value)).toEqual({});
  });

  it("reports a value that isn't a collection by its path", () => {
    storedCollection("widgets", 5);
    expect(reportUnreadableRecord).toHaveBeenCalledExactlyOnceWith(
      "widgets",
      expect.any(Error),
    );
  });
});
