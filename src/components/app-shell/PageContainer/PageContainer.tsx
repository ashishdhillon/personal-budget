import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface PageContainerProps {
  children: ReactNode;
  /** How the page lays out its sections, such as `flex flex-col gap-6`. */
  className?: string;
}

/**
 * The centred column a full-width page's content sits in. Pages share it so
 * their breadcrumbs and headings start at the same left edge (#955).
 */
export function PageContainer({ children, className }: PageContainerProps) {
  return (
    <div
      className={cn(
        className,
        // Last, so a page's own classes can't change the shared column.
        // eslint-disable-next-line no-restricted-syntax -- The one place that sets the page width.
        "mx-auto w-full max-w-5xl px-4 py-8",
      )}
    >
      {children}
    </div>
  );
}
