#!/usr/bin/env node
/**
 * Seed the STAGING Firebase project with a small set of email/password test
 * users, each carrying a distinct, recognizable data profile so staging testing
 * exercises realistic states.
 *
 * Safety: the script refuses to run unless FIREBASE_PROJECT_ID names a staging
 * project (must contain "staging"), so it can never touch production. The
 * separate staging Firebase project (#319) is the real safety boundary.
 *
 * Idempotent: profiles use deterministic child keys and each user's subtree is
 * written with a single `set()` at `/users/{uid}`, so re-running upserts the
 * same nodes rather than duplicating — and resets the account to a known state.
 *
 * Required env (staging service account + RTDB; same vars as src/lib/firebase/admin.ts):
 *   FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY, FIREBASE_DATABASE_URL.
 * Optional: STAGING_TEST_PASSWORD — only for logging in as a test user by password
 *   (e.g. manual UI UAT). The MCP test harness mints ID tokens via the Admin SDK
 *   (custom token) and never uses it, so when unset a random throwaway is used.
 *
 * Run: node scripts/seed-staging.mjs   (see docs/staging-test-accounts.md)
 *
 * The profiles live in src/server/test-user/staging-profiles.ts, shared with the
 * local test users (#321).
 */

import { randomBytes } from "crypto";
import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getDatabase } from "firebase-admin/database";

import { buildProfiles } from "../src/server/test-user/staging-profiles.ts";

const STAGING_MARKER = "staging";

// Staging-only accounts. Emails use the non-routable `.test` TLD so they can
// never collide with a real user; the password is optional (see the header).
const TEST_ACCOUNTS = [
  {
    key: "new",
    email: "new-user@staging.test",
    label: "New user",
    description: "No data — the first-run empty state.",
  },
  {
    key: "active",
    email: "active@staging.test",
    label: "Active user",
    description:
      "Multiple ledgers, transactions, goals, an annuity, and reconciliation setup.",
  },
  {
    key: "edge",
    email: "edge@staging.test",
    label: "Edge cases",
    description:
      "A fully-funded goal and a cash-capped ledger for boundary testing.",
  },
];

/**
 * Throw unless `projectId` names a staging project. This is the production
 * guard: a production project id will not contain "staging", so seeding aborts.
 */
function assertStagingProject(projectId) {
  if (!projectId || !projectId.includes(STAGING_MARKER)) {
    throw new Error(
      `Refusing to seed: FIREBASE_PROJECT_ID (${projectId ? `"${projectId}"` : "unset"}) is not a staging project — it must contain "${STAGING_MARKER}". This guard prevents seeding production.`,
    );
  }
  return projectId;
}

async function ensureUser(auth, email, password) {
  try {
    const user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { password, emailVerified: true });
    return user.uid;
  } catch (error) {
    if (error.code === "auth/user-not-found") {
      const created = await auth.createUser({
        email,
        password,
        emailVerified: true,
      });
      return created.uid;
    }
    throw error;
  }
}

async function main() {
  const projectId = assertStagingProject(process.env["FIREBASE_PROJECT_ID"]);
  // Optional: only used for password login (manual UI UAT). The MCP harness mints
  // tokens via the Admin SDK, so when unset a random throwaway keeps each Firebase
  // account with a valid (but unused) password.
  const password =
    process.env["STAGING_TEST_PASSWORD"] ??
    randomBytes(18).toString("base64url");

  const app =
    getApps().find((a) => a.name === "[DEFAULT]") ??
    initializeApp({
      credential: cert({
        projectId,
        clientEmail: process.env["FIREBASE_CLIENT_EMAIL"],
        privateKey: process.env["FIREBASE_PRIVATE_KEY"]?.replace(/\\n/g, "\n"),
      }),
      databaseURL: process.env["FIREBASE_DATABASE_URL"],
    });

  const auth = getAuth(app);
  const db = getDatabase(app);
  const profiles = buildProfiles();

  for (const account of TEST_ACCOUNTS) {
    const uid = await ensureUser(auth, account.email, password);
    // Full-subtree set = deterministic upsert; resets the account to its profile.
    await db.ref(`/users/${uid}`).set(profiles[account.key]);
    console.log(`Seeded ${account.email} (${account.label}) → uid ${uid}`);
  }

  console.log(`Done. Seeded ${TEST_ACCOUNTS.length} staging test account(s).`);
}

if (import.meta.url === `file://${process.argv[1]}`) {
  // `--dump-profiles` prints the profile data as JSON and exits without touching
  // Firebase — used by the test suite to assert the seed shapes.
  if (process.argv.includes("--dump-profiles")) {
    console.log(JSON.stringify(buildProfiles(), null, 2));
    process.exit(0);
  }
  main()
    .then(() => process.exit(0))
    .catch((error) => {
      console.error(error.message);
      process.exit(1);
    });
}
