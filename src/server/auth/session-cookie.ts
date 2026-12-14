import { cookies } from "next/headers";

import {
  PREVIEW_COOKIE_DOMAIN,
  PREVIEW_SESSION_COOKIE_NAME,
  sharedSignInScope,
} from "@/lib/auth/shared-sign-in-scope";
import { SESSION_COOKIE_NAME } from "@/lib/auth-constants";

async function writeSessionCookie(
  host: string | null,
  value: string,
  maxAge: number,
): Promise<void> {
  const cookieStore = await cookies();
  const options = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    maxAge,
    path: "/",
  } as const;

  if (sharedSignInScope(host) !== "preview") {
    cookieStore.set(SESSION_COOKIE_NAME, value, options);
    return;
  }
  cookieStore.set(PREVIEW_SESSION_COOKIE_NAME, value, {
    ...options,
    domain: PREVIEW_COOKIE_DOMAIN,
    // Strict would withhold the cookie when a preview is opened from a link on
    // another site, such as its PR comment, and show the sign-in page.
    sameSite: "lax",
  });
  // Nothing on this host reads the host-only cookie any more; drop any leftover.
  cookieStore.set(SESSION_COOKIE_NAME, "", { ...options, maxAge: 0 });
}

export function setSessionCookie(
  host: string | null,
  value: string,
  maxAgeSeconds: number,
): Promise<void> {
  return writeSessionCookie(host, value, maxAgeSeconds);
}

export function clearSessionCookie(host: string | null): Promise<void> {
  return writeSessionCookie(host, "", 0);
}
