import { useEffect, useState } from "react";

import { isPublicPath } from "@/lib/auth/public-paths";
import {
  isSharedSignInEnabled,
  reconcileSharedSignIn,
} from "@/services/shared-sign-in";

// Also the retry delay after a failure. The minimum keeps a browser clock running
// ahead of the server's from re-checking in a loop.
const MIN_RECHECK_MS = 60_000;

/**
 * On hosts that share sign-in, keeps the Firebase client on the session cookie's
 * user while a protected page is open: on each navigation, when the tab regains focus
 * (the user may have signed out or switched user on another host), and when the
 * session expires. A no-op everywhere else.
 *
 * Returns true once the page is reloading because the two no longer match. The
 * reload lets the middleware route to /sign-in, or starts clean as the new user.
 */
export function useSharedSignIn(pathname: string): boolean {
  const [isReloading, setIsReloading] = useState(false);

  useEffect(() => {
    if (isPublicPath(pathname) || !isSharedSignInEnabled()) {
      return;
    }
    const controller = new AbortController();
    const { signal } = controller;
    let isRunning = false;
    let recheckTimer: ReturnType<typeof setTimeout> | undefined;

    function scheduleRecheck(delay: number) {
      clearTimeout(recheckTimer);
      recheckTimer = setTimeout(() => void reconcile(), delay);
    }

    async function reconcile() {
      if (isRunning) return;
      isRunning = true;
      try {
        const result = await reconcileSharedSignIn(signal);
        if (signal.aborted) return;
        if (result.status === "stale") {
          setIsReloading(true);
          window.location.reload();
          return;
        }
        scheduleRecheck(
          Math.max(result.expiresAt - Date.now(), MIN_RECHECK_MS),
        );
      } catch {
        if (signal.aborted) return;
        // No error detail: it could carry the token.
        console.error("Could not restore the shared sign-in. Reload to retry.");
        scheduleRecheck(MIN_RECHECK_MS);
      } finally {
        isRunning = false;
      }
    }

    function handleFocus() {
      void reconcile();
    }

    void reconcile();
    window.addEventListener("focus", handleFocus);
    return () => {
      controller.abort();
      clearTimeout(recheckTimer);
      window.removeEventListener("focus", handleFocus);
    };
  }, [pathname]);

  return isReloading;
}
