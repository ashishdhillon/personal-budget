import { describe, expect, it } from "vitest";

import {
  type DataExport,
  isExportableAfterRestore,
  MAX_DATA_EXPORT_BYTES,
  measuredExportBytes,
} from "@/lib/data-export/format";

function makeExport(data: DataExport["data"]): DataExport {
  return {
    data,
    exportedAt: "2026-12-16T18:00:00.000Z",
    format: "personal-budget-export",
    version: 1,
  };
}

describe("isExportableAfterRestore", () => {
  it("accepts data that exports under the limit", () => {
    expect(isExportableAfterRestore(makeExport({ settings: { a: 1 } }))).toBe(
      true,
    );
  });

  // Indenting and escaping roughly doubles these short entries.
  it("refuses data whose indented, escaped export is over the limit", () => {
    const entries: Record<string, number> = {};
    for (let index = 0; index < 300_000; index++) {
      entries[`k${String(index)}`] = 1;
    }
    expect(isExportableAfterRestore(makeExport({ entries }))).toBe(false);
  });

  // The database reads an object keyed 0, 2, 4, … back as an array with a
  // null in every gap, each on its own indented line in the export.
  it("measures integer-keyed data as the array the database reads back", () => {
    const sparse: Record<string, number> = {};
    for (let index = 0; index < 100_000; index += 2) {
      sparse[String(index)] = 1;
    }
    let nested: Record<string, unknown> = sparse;
    for (let level = 0; level < 20; level++) {
      nested = { a: nested };
    }
    expect(isExportableAfterRestore(makeExport({ nested }))).toBe(false);
  });

  it("allows the same data under keys the database keeps as an object", () => {
    const named: Record<string, number> = {};
    for (let index = 0; index < 100_000; index += 2) {
      named[`k${String(index)}`] = 1;
    }
    let nested: Record<string, unknown> = named;
    for (let level = 0; level < 20; level++) {
      nested = { a: nested };
    }
    expect(isExportableAfterRestore(makeExport({ nested }))).toBe(true);
  });

  // Export and restore allow for the same release and timestamp, so a file
  // exported right at the limit still restores.
  it("accepts a file exported exactly at the limit", () => {
    const base = makeExport({ notes: "" });
    const notes = "x".repeat(MAX_DATA_EXPORT_BYTES - measuredExportBytes(base));
    const exported = makeExport({ notes });
    expect([
      measuredExportBytes(exported),
      isExportableAfterRestore(exported),
    ]).toEqual([MAX_DATA_EXPORT_BYTES, true]);
  });
});
