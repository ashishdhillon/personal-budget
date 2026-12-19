import { z } from "zod";

import {
  DATA_EXPORT_FORMAT,
  DATA_EXPORT_VERSION,
  type DataExport,
} from "@/lib/data-export/format";
import { isIsoMonth } from "@/lib/dates";
import { isStorableKey } from "@/lib/firebase/keys";

/**
 * Reads an export file back for a restore, refusing anything that is not a
 * well-formed export of a supported version, or that the database could not
 * store exactly as written. `data` is otherwise left raw, so a hand-edited
 * file restores exactly what it says. Used by both the browser (to check a
 * file before asking to confirm) and the server (which never trusts that).
 */

/** Why a file can't be restored. */
export type DataExportProblem =
  "not-an-export" | "not-json" | "unstorable" | "unsupported-version";

/**
 * Where, and why, a file holds something the database can't store. `path`
 * runs from `data` down to the offending key or value, so a hand-edited file
 * can be fixed.
 */
export interface UnstorableValue {
  path: string[];
  reason:
    | "bad-key"
    | "bad-month"
    | "not-a-number"
    | "not-json"
    | "path-too-long"
    | "too-deep";
}

export type ParsedDataExport =
  | { ok: true; value: DataExport }
  | { ok: false; problem: "unstorable"; unstorable: UnstorableValue }
  | { ok: false; problem: Exclude<DataExportProblem, "unstorable"> };

/** The Realtime Database's deepest nesting, counting `users/{uid}` itself. */
export const MAX_DATA_DEPTH = 30;

/**
 * The database's longest path, in UTF-8 bytes counted the way its SDK counts
 * them: each segment plus a `/` before it.
 */
const MAX_PATH_BYTES = 768;
// The parser doesn't know whose file it is, so it allows for the longest uid
// Firebase Auth issues (128 bytes): `/users/<uid>` takes 135 bytes.
const USER_ROOT_BYTES = "/users/".length + 128;

const encoder = new TextEncoder();

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

const envelopeSchema = z.object({
  appRelease: z.string().optional(),
  // A custom check keeps the parsed object itself: zod's record would copy it
  // and silently drop some keys (`__proto__`) instead of refusing them.
  data: z.custom<Record<string, unknown>>(isPlainObject),
  exportedAt: z.iso.datetime(),
  format: z.literal(DATA_EXPORT_FORMAT),
  version: z.number(),
});

/**
 * Why Firebase could not store `value` as given, or undefined if it can.
 * `pathBytes` is the length of the path down to `value`, as the database
 * measures it.
 */
function unstorableValue(
  value: unknown,
  path: string[],
  pathBytes: number,
): UnstorableValue | undefined {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return undefined;
  }
  if (typeof value === "number") {
    return Number.isFinite(value)
      ? undefined
      : { path, reason: "not-a-number" };
  }
  if (typeof value !== "object") {
    return { path, reason: "not-json" };
  }
  if (path.length > MAX_DATA_DEPTH) {
    return { path, reason: "too-deep" };
  }
  for (const [key, child] of Object.entries(value)) {
    const childPath = [...path, key];
    if (!isStorableKey(key)) {
      return { path: childPath, reason: "bad-key" };
    }
    const childBytes = pathBytes + 1 + encoder.encode(key).byteLength;
    if (childBytes > MAX_PATH_BYTES) {
      return { path: childPath, reason: "path-too-long" };
    }
    const found = unstorableValue(child, childPath, childBytes);
    if (found !== undefined) {
      return found;
    }
  }
  return undefined;
}

/**
 * What `firebase/database.rules.json` would refuse. The Admin SDK skips the
 * rules, so a restore checks their `.validate`s here: a reconciliation's key
 * must be a `YYYY-MM` month. `MIRRORED_RULE_PATHS` lists them, and a spec
 * fails if the rules gain one this doesn't check.
 */
export const MIRRORED_RULE_PATHS = ["reconciliations/$month"] as const;

function ruleViolation(
  data: Record<string, unknown>,
): UnstorableValue | undefined {
  const reconciliations = data["reconciliations"];
  // An array is stored as keys "0", "1", …, which the rule refuses too.
  if (typeof reconciliations !== "object" || reconciliations === null) {
    return undefined;
  }
  const badMonth = Object.keys(reconciliations).find(
    (month) => !isIsoMonth(month),
  );
  return badMonth === undefined
    ? undefined
    : { path: ["data", "reconciliations", badMonth], reason: "bad-month" };
}

export function parseDataExport(value: unknown): ParsedDataExport {
  const envelope = envelopeSchema.safeParse(value);
  if (!envelope.success) {
    return { ok: false, problem: "not-an-export" };
  }
  const { appRelease, data, exportedAt, format, version } = envelope.data;
  if (version !== DATA_EXPORT_VERSION) {
    return { ok: false, problem: "unsupported-version" };
  }
  const unstorable =
    unstorableValue(data, ["data"], USER_ROOT_BYTES) ?? ruleViolation(data);
  if (unstorable !== undefined) {
    return { ok: false, problem: "unstorable", unstorable };
  }
  return {
    ok: true,
    value: {
      format,
      version,
      exportedAt,
      ...(appRelease === undefined ? {} : { appRelease }),
      data,
    },
  };
}

/** `parseDataExport` over an export file's text. */
export function parseDataExportText(text: string): ParsedDataExport {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, problem: "not-json" };
  }
  return parseDataExport(value);
}
