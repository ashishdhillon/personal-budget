import { signInWithCustomToken } from "firebase/auth";

import { sharedSignInScope } from "@/lib/auth/shared-sign-in-scope";
import { getClientAuth } from "@/lib/firebase/client";

interface ExchangeResponse {
  uid: string;
  expiresAt: number;
  customToken?: string;
}

/**
 * - `signed-in`: the Firebase client and the cookie agree on the user
 * - `stale`: the cookie is gone or is another user's; this page must reload
 */
export type SharedSignInResult =
  { status: "signed-in"; expiresAt: number } | { status: "stale" };

export function isSharedSignInEnabled(): boolean {
  return (
    typeof window !== "undefined" &&
    sharedSignInScope(window.location.host) !== undefined
  );
}

// Firebase can't abort a sign-in once it has started, so the next check waits for
// it. Otherwise the slower of two could finish last, as an out-of-date user.
let pendingSignIn: Promise<unknown> | undefined;

/**
 * Bring the Firebase client in line with the shared session cookie: sign it in
 * as the cookie's user if it has none, or report that it no longer matches.
 * Aborting stops a superseded check from signing in an out-of-date user.
 */
export async function reconcileSharedSignIn(
  signal: AbortSignal,
): Promise<SharedSignInResult> {
  await Promise.allSettled([pendingSignIn]);
  const auth = getClientAuth();
  await auth.authStateReady();
  const currentUid = auth.currentUser?.uid;

  const response = await fetch("/api/auth/session/exchange", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ currentUid }),
    cache: "no-store",
    signal,
  });
  if (response.status === 401) {
    return { status: "stale" };
  }
  if (!response.ok) {
    throw new Error("Failed to exchange the shared session");
  }

  const { uid, expiresAt, customToken } =
    (await response.json()) as ExchangeResponse;
  signal.throwIfAborted();
  if (customToken !== undefined) {
    pendingSignIn = signInWithCustomToken(auth, customToken);
    await pendingSignIn;
  } else if (uid !== currentUid) {
    return { status: "stale" };
  }
  return { status: "signed-in", expiresAt };
}
