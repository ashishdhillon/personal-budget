import { SESSION_COOKIE_NAME } from "@/lib/auth-constants";

/**
 * Where one sign-in is shared between hosts (docs/shared-sign-in.md):
 *   - `preview` — PR previews, which share a cookie on their parent domain
 *   - `local`   — dev servers, whose `localhost` cookies already span ports
 */
export type SharedSignInScope = "local" | "preview";

export const PREVIEW_COOKIE_DOMAIN = "preview.budget.reedmartz.com";

/**
 * Deliberately not `session`: a host-only `session` cookie left by older code
 * can't shadow this one, and a preview running older code ignores it instead of
 * passing its middleware with no Firebase user behind it.
 */
export const PREVIEW_SESSION_COOKIE_NAME = "preview_session";

const PREVIEW_HOST = /^pr-\d+\.preview\.budget\.reedmartz\.com$/;
const LOCAL_HOST = /^(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

/**
 * The safety gate for sharing sign-in, used by both the server (with the `host`
 * header) and the browser (with `location.host`). Every condition must match,
 * so an unknown or missing value means off. Staging runs in the same Vercel
 * environment as previews, hence the host check as well as the app environment.
 */
export function sharedSignInScope(
  host: string | null | undefined,
): SharedSignInScope | undefined {
  // Only ever the staging Firebase project, whatever else is misconfigured.
  if (!process.env["NEXT_PUBLIC_FIREBASE_PROJECT_ID"]?.includes("staging")) {
    return undefined;
  }
  if (!host) {
    return undefined;
  }
  // Every deployed build has NODE_ENV=production, so this is `next dev` only.
  if (process.env.NODE_ENV === "development") {
    return LOCAL_HOST.test(host) ? "local" : undefined;
  }
  return process.env["NEXT_PUBLIC_APP_ENV"] === "preview" &&
    PREVIEW_HOST.test(host)
    ? "preview"
    : undefined;
}

/** The one cookie that identifies the user on `host`. */
export function sessionCookieName(host: string | null | undefined): string {
  return sharedSignInScope(host) === "preview"
    ? PREVIEW_SESSION_COOKIE_NAME
    : SESSION_COOKIE_NAME;
}
