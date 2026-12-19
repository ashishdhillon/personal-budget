import * as Sentry from "@sentry/nextjs";

// The SDK sends all of this by default. Requests carry the session cookie and
// the user's amounts and account names, and an error report needs none of it:
// it still has the method, path, route and stack trace.
const SERVER_DATA_COLLECTION = {
  cookies: false,
  httpBodies: [],
  httpHeaders: false,
  urlQueryParams: false,
  userInfo: false,
} satisfies Sentry.NodeOptions["dataCollection"];

export async function register(): Promise<void> {
  const dsn = process.env["NEXT_PUBLIC_SENTRY_DSN"];

  if (process.env["NEXT_RUNTIME"] === "nodejs") {
    const { initSentry } = await import("@/lib/sentry-init");
    initSentry(dsn, { dataCollection: SERVER_DATA_COLLECTION });
  }

  if (process.env["NEXT_RUNTIME"] === "edge") {
    const { initSentry } = await import("@/lib/sentry-init");
    initSentry(dsn, { dataCollection: SERVER_DATA_COLLECTION });
  }
}

// Next.js passes the errors it catches in server components, route handlers and
// middleware to this export and nowhere else. A Turbopack build doesn't warn
// when it is missing (#922).
export const onRequestError = Sentry.captureRequestError;
