import { TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

export interface GoalFieldWarningProps {
  children: ReactNode;
  className?: string;
  /** Lets a field point at this warning with aria-describedby. */
  id?: string;
}

/** Warns, under a goal form field, that a change does more than it seems. */
export function GoalFieldWarning({
  children,
  className,
  id,
}: GoalFieldWarningProps) {
  return (
    <p
      id={id}
      role="status"
      className={cn(
        "flex items-start gap-1.5 text-xs text-amber-700 dark:text-amber-400",
        className,
      )}
    >
      <TriangleAlert aria-hidden="true" className="mt-px size-3.5 shrink-0" />
      <span>{children}</span>
    </p>
  );
}
