#!/usr/bin/env node
/**
 * Deploys firebase/database.rules.json to a Realtime Database, or checks that
 * the live rules still match it. See docs/database-rules-deployment.md.
 *
 * Usage:
 *   node scripts/database-rules.mjs <check|deploy> --env=<staging|production>
 *
 * Requires GOOGLE_OAUTH_ACCESS_TOKEN, an OAuth access token for an identity
 * with `firebasedatabase.instances.update` on the target project. The database
 * URL comes from deployment/{env}.yml.
 *
 * Exits 0 when the live rules match the repo, 1 on drift or any error.
 */

import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ACTIONS = ["check", "deploy"];
const ENVIRONMENTS = ["staging", "production"];
const REQUEST_TIMEOUT_MS = 30_000;

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Parses rules source, which may carry the comments Firebase allows in it. */
export function parseRules(source) {
  // Matching strings first keeps a `//` inside a rule expression intact.
  const withoutComments = source.replace(
    /("(?:\\.|[^"\\])*")|\/\/[^\n]*|\/\*[\s\S]*?\*\//g,
    (_match, string) => string ?? "",
  );
  return JSON.parse(withoutComments);
}

function isNode(value) {
  return typeof value === "object" && value !== null;
}

/** Lists the paths whose rules differ, ignoring comments and key order. */
export function diffRules(expected, live, path = "") {
  if (!isNode(expected) || !isNode(live)) {
    return expected === live ? [] : [path || "/"];
  }
  const keys = new Set([...Object.keys(expected), ...Object.keys(live)]);
  return [...keys]
    .sort()
    .flatMap((key) => diffRules(expected[key], live[key], `${path}/${key}`));
}

/** Reads FIREBASE_DATABASE_URL out of a deployment/{env}.yml file. */
export function readDatabaseUrl(config) {
  const url = /^\s+FIREBASE_DATABASE_URL:\s*"([^"]+)"/m.exec(config)?.[1];
  if (!url) throw new Error("FIREBASE_DATABASE_URL not found in the config");
  return url;
}

export function parseArgs(argv) {
  const [action, envFlag, ...rest] = argv;
  const environment = envFlag?.replace(/^--env=/, "");
  if (
    !ACTIONS.includes(action) ||
    !ENVIRONMENTS.includes(environment) ||
    rest.length > 0
  ) {
    throw new Error(
      "Usage: database-rules.mjs <check|deploy> --env=<staging|production>",
    );
  }
  return { action, environment };
}

async function requestRules(databaseUrl, token, { query = "", ...init } = {}) {
  const url = new URL(`/.settings/rules.json${query}`, databaseUrl);
  const response = await fetch(url, {
    ...init,
    headers: { ...init.headers, Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const body = await response.text();
  if (!response.ok) {
    throw new Error(
      `${init.method ?? "GET"} ${url.origin}${url.pathname} failed: ${response.status} ${body.trim()}`,
    );
  }
  return body;
}

/** Deploys when asked, then returns the paths where live rules differ. */
export async function syncRules({ action, databaseUrl, source, token }) {
  const expected = parseRules(source);
  if (action === "deploy") {
    await requestRules(databaseUrl, token, {
      method: "PUT",
      body: source,
      headers: { "Content-Type": "application/json; charset=utf-8" },
    });
  }
  // `format=strict` returns plain JSON, with the source's comments removed.
  const live = await requestRules(databaseUrl, token, {
    query: "?format=strict",
  });
  return diffRules(expected, JSON.parse(live));
}

/** Throws, naming only the paths, when the live rules differ from the repo. */
export function assertNoDrift(environment, drift) {
  if (drift.length > 0) {
    // Paths only: this runs in a public repo's logs, and the live value of a
    // rule that is too open would advertise the hole.
    throw new Error(
      `${environment} rules differ from firebase/database.rules.json at:\n` +
        drift.map((path) => `  ${path}`).join("\n"),
    );
  }
}

async function main() {
  const { action, environment } = parseArgs(process.argv.slice(2));
  const token = process.env.GOOGLE_OAUTH_ACCESS_TOKEN;
  if (!token) throw new Error("GOOGLE_OAUTH_ACCESS_TOKEN is not set");

  const drift = await syncRules({
    action,
    databaseUrl: readDatabaseUrl(
      readFileSync(join(root, "deployment", `${environment}.yml`), "utf8"),
    ),
    source: readFileSync(join(root, "firebase/database.rules.json"), "utf8"),
    token,
  });

  assertNoDrift(environment, drift);
  console.log(`${environment} rules match firebase/database.rules.json`);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  try {
    await main();
  } catch (error) {
    console.error(error instanceof Error ? error.message : error);
    // A failed fetch keeps the reason (DNS, TLS, timeout) in its cause.
    if (error instanceof Error && error.cause) console.error(error.cause);
    process.exitCode = 1;
  }
}
