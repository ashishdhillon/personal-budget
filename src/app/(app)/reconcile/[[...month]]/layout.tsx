import type { ReactNode } from "react";

interface ReconcileLayoutProps {
  children: ReactNode;
}

/**
 * Prerenders /reconcile, so following a link to it doesn't wait for the server.
 * A month's page is rendered when first asked for. This can't go in the page,
 * which is a client component.
 */
export function generateStaticParams() {
  return [{ month: [] }];
}

export default function ReconcileLayout({ children }: ReconcileLayoutProps) {
  return children;
}
