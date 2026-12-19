import type { StoredUserData } from "@/lib/user-data";

/**
 * The file a user's data export is downloaded as: everything stored under
 * `users/${uid}`, exactly as stored, wrapped with what identifies the file.
 * `data` is raw — never parsed or converted — so records today's schema
 * would drop or rewrite survive the round trip, and a person can hand-edit
 * the file to work around a breaking schema change before restoring it.
 */

export const DATA_EXPORT_FORMAT = "personal-budget-export";

/** Bump when the envelope below changes shape, not when `data` does. */
export const DATA_EXPORT_VERSION = 1;

export interface DataExport {
  format: typeof DATA_EXPORT_FORMAT;
  version: typeof DATA_EXPORT_VERSION;
  /** When the export was taken, as an ISO 8601 UTC timestamp. */
  exportedAt: string;
  /**
   * The release (commit) of the app that wrote the export, when known. `data`
   * has no schema version of its own yet (#744), so this is what says which
   * schema it is in.
   */
  appRelease?: string;
  /** `users/${uid}` as stored; `{}` when the user has no data. */
  data: StoredUserData;
}

/**
 * The largest export served. Vercel caps a function's response at 4.5 MB;
 * stopping short of it gives the caller a clear error instead of the
 * platform's.
 */
export const MAX_DATA_EXPORT_BYTES = 4_000_000;

/** The export is over `MAX_DATA_EXPORT_BYTES`; `bytes` when it was measured. */
export class DataExportTooLargeError extends Error {
  constructor(bytes?: number) {
    super(
      `The export is ${bytes === undefined ? "" : `${String(bytes)} bytes, `}over the ${String(MAX_DATA_EXPORT_BYTES)}-byte limit`,
    );
    this.name = "DataExportTooLargeError";
  }
}

/**
 * An export's size against `MAX_DATA_EXPORT_BYTES`: its text escaped as a
 * JSON string, as the MCP tool sends it, which is larger than the file. One
 * measure then covers both the download and the tool.
 */
function dataExportBytes(text: string): number {
  return new TextEncoder().encode(JSON.stringify(text)).byteLength;
}

// Stand-ins for what the next export stamps in place of an export's own
// release and time: room for any release (a commit SHA is 40 characters),
// and a full timestamp. Export and restore both measure with them, so a file
// export allowed always restores.
const ENVELOPE_ALLOWANCE = {
  appRelease: "x".repeat(64),
  exportedAt: "2000-01-01T00:00:00.000Z",
};

/**
 * How large `exported` counts against `MAX_DATA_EXPORT_BYTES`, whatever
 * release and time a later export stamps on the same data.
 */
export function measuredExportBytes(exported: DataExport): number {
  return dataExportBytes(
    serializeDataExport({ ...exported, ...ENVELOPE_ALLOWANCE }),
  );
}

const ARRAY_INDEX = /^(0|[1-9][0-9]*)$/;

/**
 * `value` as the database hands it back: null and empty children dropped,
 * and an object whose keys are mostly small integers read as an array with
 * `null` in its gaps, which can export far larger than it was written.
 */
function asStored(value: unknown): unknown {
  if (typeof value !== "object" || value === null) {
    return value;
  }
  const children = new Map<string, unknown>();
  for (const [key, child] of Object.entries(value)) {
    const stored = asStored(child);
    if (stored !== null) {
      children.set(key, stored);
    }
  }
  if (children.size === 0) {
    return null;
  }
  const keys = [...children.keys()];
  const maxIndex = keys.every((key) => ARRAY_INDEX.test(key))
    ? Math.max(...keys.map(Number))
    : undefined;
  return maxIndex !== undefined && maxIndex < 2 * children.size
    ? Array.from(
        { length: maxIndex + 1 },
        (_, index) => children.get(String(index)) ?? null,
      )
    : Object.fromEntries(children);
}

/**
 * Whether the account could still be exported once `exported` is restored,
 * measured on the data as the database will hand it back, so a restore never
 * leaves the user without a backup.
 */
export function isExportableAfterRestore(exported: DataExport): boolean {
  const bytes = measuredExportBytes({
    ...exported,
    data: (asStored(exported.data) ?? {}) as StoredUserData,
  });
  return bytes <= MAX_DATA_EXPORT_BYTES;
}

/** The export as its file's text: indented, since people may hand-edit it. */
export function serializeDataExport(exported: DataExport): string {
  return JSON.stringify(exported, null, 2);
}

/**
 * The export's file name, stamped with a file-name-safe time from
 * `@/lib/dates` (`formatLocalFilenameTimestamp` or `formatUtcFilenameTimestamp`).
 */
export function dataExportFilename(timestamp: string): string {
  return `${DATA_EXPORT_FORMAT}-${timestamp}.json`;
}
