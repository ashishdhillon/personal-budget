#!/usr/bin/env node
/**
 * Checks that the built browser bundle includes the Sentry entry point.
 *
 * Next.js finds the browser entry point by file name, so a wrong or outdated
 * name fails silently: the build passes and client errors are never reported
 * (#514). When the build picks up `src/instrumentation-client.ts`, the DSN is
 * inlined in one of the chunks that every page loads, so this looks for it there.
 *
 * Run `pnpm build` first, with the same NEXT_PUBLIC_SENTRY_DSN set. Any value
 * works, since nothing is sent. Exits 0 if one of those chunks contains the DSN,
 * 1 otherwise.
 */

import { existsSync, readFileSync } from "fs";
import { join } from "path";

const manifestPath = join(".next", "build-manifest.json");
const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (!dsn) {
  console.error("error: set NEXT_PUBLIC_SENTRY_DSN to the value built with.");
  process.exit(1);
}
if (!existsSync(manifestPath)) {
  console.error(`error: ${manifestPath} not found — run \`pnpm build\` first.`);
  process.exit(1);
}

const { rootMainFiles } = JSON.parse(readFileSync(manifestPath, "utf8"));
const chunk = rootMainFiles.find((file) =>
  readFileSync(join(".next", file), "utf8").includes(dsn),
);

if (chunk === undefined) {
  console.error(
    "FAIL: no chunk that every page loads contains the Sentry DSN, so the browser never initialises Sentry. Check that src/instrumentation-client.ts exists and calls initSentry, and that this Next.js version still loads that file name.",
  );
  process.exit(1);
}
console.log(`ok: the Sentry DSN is in ${chunk}, which every page loads`);
