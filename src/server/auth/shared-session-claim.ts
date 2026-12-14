/**
 * Marks a Firebase sign-in that came from exchanging a session cookie. Firebase
 * copies it into every ID token of that sign-in, refreshed ones included.
 */
export const SHARED_SESSION_CLAIM = "sharedSession";

/**
 * Whether an ID token belongs to an exchanged sign-in. Such a sign-in has a new
 * sign-in time, so turning it back into a session cookie would extend the
 * original session past its expiry. This only reads the payload: a caller that
 * strips the claim breaks the signature, which `createSessionCookie` rejects.
 */
export function isSharedSessionToken(idToken: string): boolean {
  try {
    const payload = JSON.parse(
      Buffer.from(idToken.split(".")[1] ?? "", "base64url").toString("utf8"),
    ) as Record<string, unknown>;
    return payload[SHARED_SESSION_CLAIM] === true;
  } catch {
    return false;
  }
}
