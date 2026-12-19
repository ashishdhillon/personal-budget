import { describe, expect, it } from "vitest";

import { type DataExport, serializeDataExport } from "@/lib/data-export/format";
import {
  MAX_DATA_DEPTH,
  parseDataExport,
  parseDataExportText,
} from "@/lib/data-export/parse";
import { formatIsoTimestamp } from "@/lib/dates";

function makeExport(overrides: Record<string, unknown> = {}) {
  return {
    format: "personal-budget-export",
    version: 1,
    exportedAt: "2026-12-16T18:00:00.000Z",
    data: { budgetLedgers: { "ledger-1": { name: "Groceries" } } },
    ...overrides,
  };
}

function problemOf(value: unknown) {
  const parsed = parseDataExport(value);
  return parsed.ok ? undefined : parsed.problem;
}

describe("parseDataExport", () => {
  it("accepts a well-formed export", () => {
    expect(parseDataExport(makeExport()).ok).toBe(true);
  });

  it("keeps data exactly as given, including fields no schema reads", () => {
    const data = { anything: { nested: [1, "two", { three: true }], n: null } };
    const parsed = parseDataExport(makeExport({ data }));
    expect(parsed.ok && parsed.value.data).toEqual(data);
  });

  it("accepts an empty export", () => {
    expect(parseDataExport(makeExport({ data: {} })).ok).toBe(true);
  });

  it("keeps the app release when present", () => {
    const parsed = parseDataExport(makeExport({ appRelease: "abc123" }));
    expect(parsed.ok && parsed.value.appRelease).toBe("abc123");
  });

  it("refuses another file format", () => {
    expect(problemOf(makeExport({ format: "something-else" }))).toBe(
      "not-an-export",
    );
  });

  it("refuses a file without data", () => {
    expect(problemOf(makeExport({ data: undefined }))).toBe("not-an-export");
  });

  it("refuses data that is an array, not a tree", () => {
    expect(problemOf(makeExport({ data: [1, 2] }))).toBe("not-an-export");
  });

  it("refuses an exportedAt that is not a timestamp", () => {
    expect(problemOf(makeExport({ exportedAt: "yesterday" }))).toBe(
      "not-an-export",
    );
  });

  it("refuses an unsupported version", () => {
    expect(problemOf(makeExport({ version: 2 }))).toBe("unsupported-version");
  });

  it.each(["a.b", "a#b", "a$b", "a[b", "a]b", "a/b", "", "a\u0001b"])(
    "refuses a key the database can't store: %j",
    (key) => {
      expect(problemOf(makeExport({ data: { ledgers: { [key]: 1 } } }))).toBe(
        "unstorable",
      );
    },
  );

  it("refuses a key over 768 bytes", () => {
    expect(problemOf(makeExport({ data: { ["k".repeat(769)]: 1 } }))).toBe(
      "unstorable",
    );
  });

  // users/{uid}/deep plus 29 levels is 32 path segments, the database's most.
  // The database limits a path's whole length, not each key's: with room
  // for the longest uid, two 400-byte keys are too long together.
  it("refuses a path longer than the database allows", () => {
    const key = "k".repeat(400);
    const parsed = parseDataExport(
      makeExport({ data: { [key]: { [key]: 1 } } }),
    );
    expect(
      parsed.ok || parsed.problem !== "unstorable"
        ? undefined
        : parsed.unstorable.reason,
    ).toBe("path-too-long");
  });

  it("accepts a long key whose whole path fits", () => {
    expect(
      parseDataExport(makeExport({ data: { ["k".repeat(600)]: 1 } })).ok,
    ).toBe(true);
  });

  it("accepts nesting at the database's limit", () => {
    let deep: unknown = 1;
    for (let level = 0; level < MAX_DATA_DEPTH - 1; level++) {
      deep = { level: deep };
    }
    expect(parseDataExport(makeExport({ data: { deep } })).ok).toBe(true);
  });

  it("refuses a reconciliation month the database rules would refuse", () => {
    expect(
      problemOf(makeExport({ data: { reconciliations: { "2026-1": {} } } })),
    ).toBe("unstorable");
  });

  it("refuses reconciliations given as an array, stored as keys 0, 1, …", () => {
    expect(
      problemOf(makeExport({ data: { reconciliations: [{ a: 1 }] } })),
    ).toBe("unstorable");
  });

  it("accepts YYYY-MM reconciliation months", () => {
    expect(
      parseDataExport(
        makeExport({ data: { reconciliations: { "2026-12": { a: 1 } } } }),
      ).ok,
    ).toBe(true);
  });

  it("refuses nesting deeper than the database allows", () => {
    let deep: unknown = 1;
    for (let level = 0; level < MAX_DATA_DEPTH; level++) {
      deep = { level: deep };
    }
    expect(problemOf(makeExport({ data: { deep } }))).toBe("unstorable");
  });

  it("names where an unstorable key is", () => {
    const parsed = parseDataExport(
      makeExport({ data: { ledgers: { "bad.key": 1 } } }),
    );
    expect(
      parsed.ok || parsed.problem !== "unstorable"
        ? undefined
        : parsed.unstorable,
    ).toEqual({
      path: ["data", "ledgers", "bad.key"],
      reason: "bad-key",
    });
  });
});

describe("parseDataExportText", () => {
  it("refuses text that is not JSON", () => {
    const parsed = parseDataExportText("not json");
    expect(parsed.ok ? undefined : parsed.problem).toBe("not-json");
  });

  it("parses an export's text", () => {
    expect(parseDataExportText(JSON.stringify(makeExport())).ok).toBe(true);
  });

  // JSON.parse keeps a "__proto__" key, but building an object from it would
  // drop it, so a restore refuses it rather than lose it silently.
  it("refuses a number too large to store", () => {
    const text = JSON.stringify(makeExport()).replace(
      '"data":{',
      '"data":{"x":1e999,',
    );
    const parsed = parseDataExportText(text);
    expect(
      parsed.ok || parsed.problem !== "unstorable"
        ? undefined
        : parsed.unstorable,
    ).toEqual({ path: ["data", "x"], reason: "not-a-number" });
  });

  it("refuses a top-level __proto__ key rather than dropping it", () => {
    const text = JSON.stringify(makeExport()).replace(
      '"data":{',
      '"data":{"__proto__":{"a":1},',
    );
    const parsed = parseDataExportText(text);
    expect(parsed.ok ? undefined : parsed.problem).toBe("unstorable");
  });
});

describe("round trip", () => {
  it.each([undefined, "abc123"])(
    "restores a file the export wrote (appRelease %s)",
    (appRelease) => {
      const exported: DataExport = {
        format: "personal-budget-export",
        version: 1,
        exportedAt: formatIsoTimestamp(new Date("2026-12-16T18:00:00.000Z")),
        appRelease,
        data: { budgetLedgers: { "ledger-1": { name: "Groceries" } } },
      };
      const parsed = parseDataExportText(serializeDataExport(exported));
      expect(parsed.ok && parsed.value.data).toEqual(exported.data);
    },
  );
});
