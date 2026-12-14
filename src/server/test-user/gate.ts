import { testUserNameFromHost } from "@/lib/test-user/test-user-host";

const STAGING_PROJECT_ID = "personal-budget-staging-a99af";
export const STAGING_DATABASE_URL = `https://${STAGING_PROJECT_ID}-default-rtdb.firebaseio.com`;

export type TestUserRefusal =
  "cross-origin" | "not-development" | "not-staging" | "not-test-host";

export type TestUserGate =
  { name: string } | { name?: undefined; refusal: TestUserRefusal };

// The service account decides which project accepts a minted token, and the
// database URL decides where a reset lands, so both must name staging as well
// as the project ids.
function isStagingConfig(): boolean {
  return (
    process.env["FIREBASE_PROJECT_ID"] === STAGING_PROJECT_ID &&
    process.env["FIREBASE_DATABASE_URL"] === STAGING_DATABASE_URL &&
    process.env["FIREBASE_CLIENT_EMAIL"]?.endsWith(
      `@${STAGING_PROJECT_ID}.iam.gserviceaccount.com`,
    ) === true &&
    process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"] === STAGING_PROJECT_ID &&
    process.env["NEXT_PUBLIC_FIREBASE_DATABASE_URL"] === STAGING_DATABASE_URL
  );
}

/** Whether this server and host may offer a test user, and which one. */
export function checkTestUserHost(headers: Headers): TestUserGate {
  if (process.env.NODE_ENV !== "development") {
    return { refusal: "not-development" };
  }
  const name = testUserNameFromHost(headers.get("host"));
  if (name === undefined) {
    return { refusal: "not-test-host" };
  }
  return isStagingConfig() ? { name } : { refusal: "not-staging" };
}

/**
 * `checkTestUserHost`, plus the request must come from a page on the same
 * host. Browsers always send `Origin` on a POST, so a missing one is refused.
 */
export function checkTestUserRequest(headers: Headers): TestUserGate {
  const gate = checkTestUserHost(headers);
  if (gate.name === undefined) {
    return gate;
  }
  const host = headers.get("host") ?? "";
  const origin = headers.get("origin");
  return origin === `http://${host}` || origin === `https://${host}`
    ? gate
    : { refusal: "cross-origin" };
}
