import type { Auth } from "firebase/auth";

/**
 * Names the Firebase user a page is showing. The server derives the user from
 * the session cookie, so where that cookie is shared it can become another
 * user's while this page is still open; a mismatch is then refused rather than
 * mixing two users' data (docs/shared-sign-in.md).
 */
export const PAGE_USER_HEADER = "x-page-user";

/**
 * Adds the header to this page's own `/api/` requests. It wraps `fetch` so that
 * every caller passing a relative `/api/` path, as all of them do, is covered
 * without opting in. Only hosts that share sign-in do this.
 */
export function sendPageUser(auth: Auth): void {
  const originalFetch = window.fetch.bind(window);
  window.fetch = (input, init) => {
    const uid = auth.currentUser?.uid;
    if (!uid || typeof input !== "string" || !input.startsWith("/api/")) {
      return originalFetch(input, init);
    }
    const headers = new Headers(init?.headers);
    headers.set(PAGE_USER_HEADER, uid);
    return originalFetch(input, { ...init, headers });
  };
}
