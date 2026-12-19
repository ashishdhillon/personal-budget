import * as Sentry from "@sentry/nextjs";

/**
 * Initialises Sentry with the given DSN, plus any options for one runtime.
 * No-ops silently when dsn is absent so environments without a DSN, such as
 * forks, do not crash.
 */
export function initSentry(
  dsn: string | undefined,
  runtimeOptions: Pick<
    Sentry.BrowserOptions,
    "dataCollection" | "integrations"
  > = {},
): void {
  if (!dsn) return;
  Sentry.init({
    ...runtimeOptions,
    dsn,
    environment: sentryEnvironment(),
    // Errors and release health only: no performance tracing or session replay.
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
  });
}

// A dev server's `.env.local` carries a deployment's NEXT_PUBLIC_APP_ENV, so
// without the NODE_ENV check its errors would look like that deployment's.
function sentryEnvironment(): string {
  if (process.env.NODE_ENV === "development") return "development";
  // eslint-disable-next-line @typescript-eslint/prefer-nullish-coalescing -- an empty value must fall back too
  return process.env["NEXT_PUBLIC_APP_ENV"] || "development";
}
