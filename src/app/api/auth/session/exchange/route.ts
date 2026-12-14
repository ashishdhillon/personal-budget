import { FirebaseAuthError } from "firebase-admin/auth";
import type { NextRequest } from "next/server";
import { NextResponse } from "next/server";

import {
  sessionCookieName,
  sharedSignInScope,
} from "@/lib/auth/shared-sign-in-scope";
import { getAdminAuth } from "@/lib/firebase/admin";
import { clearSessionCookie } from "@/server/auth/session-cookie";
import { SHARED_SESSION_CLAIM } from "@/server/auth/shared-session-claim";

const NO_STORE = { "Cache-Control": "private, no-store" };

// The cookie itself is no good, as opposed to Firebase being unreachable.
// `auth/argument-error` is left out because the Admin SDK also reports a failure
// to fetch Google's public keys that way. Otherwise it means a malformed or badly
// signed cookie, which the middleware already turns away.
const COOKIE_REJECTION_CODES = new Set([
  "auth/session-cookie-expired",
  "auth/session-cookie-revoked",
  "auth/user-disabled",
  "auth/user-not-found",
]);

function isSameOrigin(request: NextRequest, host: string | null): boolean {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite !== null && fetchSite !== "same-origin") {
    return false;
  }
  // Previews are same-site with each other, so SameSite isn't enough.
  const origin = request.headers.get("origin");
  return (
    host !== null &&
    [`https://${host}`, `http://${host}`].includes(origin ?? "")
  );
}

async function readCurrentUid(request: NextRequest): Promise<unknown> {
  try {
    const body = (await request.json()) as { currentUid?: unknown } | null;
    return body?.currentUid;
  } catch {
    return undefined;
  }
}

function fail(error: string, status: number): NextResponse {
  return NextResponse.json({ error }, { status, headers: NO_STORE });
}

/**
 * Reports who the session cookie belongs to and, for a caller with no Firebase
 * user yet, exchanges it for a custom token. PR previews and local development
 * only; see docs/shared-sign-in.md.
 */
export async function POST(request: NextRequest) {
  const host = request.headers.get("host");
  if (
    sharedSignInScope(host) === undefined ||
    !process.env["FIREBASE_PROJECT_ID"]?.includes("staging")
  ) {
    return fail("Not found", 404);
  }
  if (!isSameOrigin(request, host)) {
    return fail("Forbidden", 403);
  }

  const cookie = request.cookies.get(sessionCookieName(host))?.value;
  if (!cookie) {
    return fail("Not signed in", 401);
  }

  let session: { uid: string; exp: number };
  try {
    session = await getAdminAuth().verifySessionCookie(cookie, true);
  } catch (error) {
    if (
      error instanceof FirebaseAuthError &&
      COOKIE_REJECTION_CODES.has(error.code)
    ) {
      // The middleware can't see a revocation and would keep letting this
      // cookie through, so remove it or the browser could never reach /sign-in.
      await clearSessionCookie(host);
      return fail("Not signed in", 401);
    }
    throw error;
  }

  const identity = { uid: session.uid, expiresAt: session.exp * 1000 };
  if ((await readCurrentUid(request)) !== undefined) {
    return NextResponse.json(identity, { headers: NO_STORE });
  }
  const customToken = await getAdminAuth().createCustomToken(session.uid, {
    [SHARED_SESSION_CLAIM]: true,
  });
  return NextResponse.json({ ...identity, customToken }, { headers: NO_STORE });
}
