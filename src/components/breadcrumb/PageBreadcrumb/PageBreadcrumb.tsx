import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb/PageBreadcrumb.copy";

export interface BreadcrumbAncestor {
  href: string;
  label: string;
}

export interface PageBreadcrumbProps {
  /**
   * The pages between the dashboard and this one, topmost first. The arrow
   * goes to the last, or to the dashboard from a top-level page.
   */
  ancestors?: readonly BreadcrumbAncestor[];
  /** This page's own crumb. Leave it out while its name loads. */
  current?: string;
}

const DASHBOARD: BreadcrumbAncestor = {
  href: "/dashboard",
  label: PAGE_BREADCRUMB_COPY.dashboard,
};

/**
 * A page's breadcrumb, with an arrow that goes up one level. Every trail starts
 * at the dashboard.
 */
export function PageBreadcrumb({
  ancestors = [],
  current,
}: PageBreadcrumbProps) {
  const crumbs = [DASHBOARD, ...ancestors];
  const parent = ancestors.at(-1) ?? DASHBOARD;

  return (
    <nav
      aria-label={PAGE_BREADCRUMB_COPY.navLabel}
      className="flex items-start gap-1 text-sm text-muted-foreground"
    >
      {/* The negative margin gives the arrow a bigger tap target than the
          line it sits on, without moving the layout. */}
      <Link
        href={parent.href}
        aria-label={PAGE_BREADCRUMB_COPY.backLabel(parent.label)}
        className="-m-1 flex h-7 shrink-0 items-center px-1 hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
      </Link>
      <span className="min-w-0 wrap-anywhere">
        {crumbs.map(({ href, label }, index) => (
          <Fragment key={href}>
            {index > 0 && " / "}
            <Link href={href} className="hover:underline">
              {label}
            </Link>
          </Fragment>
        ))}
        {current !== undefined && (
          <>
            {" / "}
            <span aria-current="page">{current}</span>
          </>
        )}
      </span>
    </nav>
  );
}
