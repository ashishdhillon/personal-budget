import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Fragment } from "react";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb/PageBreadcrumb.copy";

export interface BreadcrumbAncestor {
  href: string;
  label: string;
}

export interface PageBreadcrumbProps {
  /** The pages above this one, topmost first. The arrow goes to the last. */
  ancestors: readonly BreadcrumbAncestor[];
  /** This page's own crumb. Leave it out while its name loads. */
  current?: string;
}

/** A page's breadcrumb, with an arrow that goes up one level. */
export function PageBreadcrumb({ ancestors, current }: PageBreadcrumbProps) {
  const parent = ancestors.at(-1);

  return (
    <nav
      aria-label={PAGE_BREADCRUMB_COPY.navLabel}
      className="flex items-start gap-1 text-sm text-muted-foreground"
    >
      {parent !== undefined && (
        // The negative margin gives the arrow a bigger tap target than the
        // line it sits on, without moving the layout.
        <Link
          href={parent.href}
          aria-label={PAGE_BREADCRUMB_COPY.backLabel(parent.label)}
          className="-m-1 flex h-7 shrink-0 items-center px-1 hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
        </Link>
      )}
      <span className="min-w-0 wrap-anywhere">
        {ancestors.map(({ href, label }, index) => (
          <Fragment key={href}>
            {index > 0 && " / "}
            <Link href={href} className="hover:underline">
              {label}
            </Link>
          </Fragment>
        ))}
        {current !== undefined && (
          <>
            {ancestors.length > 0 && " / "}
            <span aria-current="page">{current}</span>
          </>
        )}
      </span>
    </nav>
  );
}
