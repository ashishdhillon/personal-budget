"use client";

import { useEffect } from "react";

/**
 * The link a click would follow to another page of this app, or `undefined`
 * when the click stays on this page, opens elsewhere or leaves the app.
 */
function leavingLink(event: MouseEvent): HTMLAnchorElement | undefined {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.altKey ||
    event.ctrlKey ||
    event.metaKey ||
    event.shiftKey ||
    !(event.target instanceof Element)
  ) {
    return undefined;
  }
  const link = event.target.closest("a[href]");
  if (
    !(link instanceof HTMLAnchorElement) ||
    link.hasAttribute("download") ||
    (link.target !== "" && link.target !== "_self")
  ) {
    return undefined;
  }
  const leavesPage =
    link.origin === window.location.origin &&
    link.pathname !== window.location.pathname;
  return leavesPage ? link : undefined;
}

/**
 * While `warning` is set, leaving the page asks first. Reloading or closing it
 * shows the browser's own "leave site?" prompt. Following a link to another
 * page of the app asks `warning` with `confirm()`, since the app's router has
 * no prompt of its own, and stays when the user cancels. One listener on the
 * document covers every link, so none needs wiring by hand.
 */
export function useWarnBeforeLeaving(warning: string | undefined) {
  useEffect(() => {
    if (warning === undefined) return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
    };
    // Capture runs before the link's own handlers, so a cancelled click never
    // reaches the router.
    const onClick = (event: MouseEvent) => {
      if (leavingLink(event) === undefined || window.confirm(warning)) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    document.addEventListener("click", onClick, true);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      document.removeEventListener("click", onClick, true);
    };
  }, [warning]);
}
