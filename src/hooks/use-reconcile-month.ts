"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  RECONCILE_PATH,
  reconcileHref,
  reconcileMonthInPath,
} from "@/components/reconcile/reconcile-href";
import {
  currentReconciliationMonth,
  latestReconciliationMonth,
} from "@/lib/reconciliation/reconciliation-month";

/**
 * The month open on /reconcile, kept in its path (`reconcileHref`). Without one
 * it is the month the page was opened in. A path with no month the page can
 * open, such as one too far ahead, shows that month too and goes to /reconcile.
 *
 * Read from the pathname, not `useParams`: only the pathname follows
 * `history.pushState`.
 */
export function useReconcileMonth() {
  const router = useRouter();
  const pathname = usePathname();
  // Read once, so midnight on the 1st can't change the month mid-entry.
  const [openedIn] = useState(currentReconciliationMonth);
  const inPath = reconcileMonthInPath(pathname);
  // `YYYY-MM` months sort as strings.
  const month =
    inPath !== undefined && inPath <= latestReconciliationMonth()
      ? inPath
      : undefined;
  const cannotOpen =
    month === undefined && pathname.startsWith(`${RECONCILE_PATH}/`);

  useEffect(() => {
    if (cannotOpen) router.replace(RECONCILE_PATH);
  }, [cannotOpen, router]);

  return {
    month: month ?? openedIn,
    /** Adds the month to the browser's history without loading the page anew. */
    setMonth: (next: string) => {
      window.history.pushState(null, "", reconcileHref(next));
    },
  };
}
