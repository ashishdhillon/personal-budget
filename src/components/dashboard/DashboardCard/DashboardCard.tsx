"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { DASHBOARD_CARD_COPY } from "@/components/dashboard/DashboardCard/DashboardCard.copy";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export type DashboardCardStatus = "error" | "loading" | "ready";

export interface DashboardCardProps {
  /** More lines below the figure. */
  children?: ReactNode;
  className?: string;
  /** A short line under the figure, or on its own when there is none. */
  detail?: string;
  /** The area's main figure; leave out when it has nothing to show. */
  figure?: string;
  /** The area's page, which the whole card opens. */
  href: string;
  /** The figures shown are the last good ones and may be out of date. */
  isOutOfDate?: boolean;
  status: DashboardCardStatus;
  title: string;
}

/** One area's figures on the dashboard, linking to its page. */
export function DashboardCard({
  children,
  className,
  detail,
  figure,
  href,
  isOutOfDate = false,
  status,
  title,
}: DashboardCardProps) {
  // The title link stretches over the whole card (its ::after fills it).
  return (
    <Card
      className={cn(
        "relative flex flex-col gap-1 p-4 transition-colors hover:bg-muted/50",
        className,
      )}
    >
      <h2 className="text-sm font-medium text-muted-foreground">
        <Link
          href={href}
          className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-ring"
        >
          {title}
        </Link>
      </h2>
      {status === "loading" && (
        <div role="status" aria-label={DASHBOARD_CARD_COPY.loading(title)}>
          <Skeleton className="h-8 w-32" />
        </div>
      )}
      {status === "error" && (
        <p role="alert" className="text-sm text-destructive">
          {DASHBOARD_CARD_COPY.loadError(title)}
        </p>
      )}
      {status === "ready" && (
        <>
          {figure !== undefined && (
            <p className="text-xl font-semibold tabular-nums">{figure}</p>
          )}
          {detail !== undefined && (
            <p className="text-sm text-muted-foreground">{detail}</p>
          )}
          {children}
          {isOutOfDate && (
            <p role="status" className="text-sm text-muted-foreground">
              {DASHBOARD_CARD_COPY.outOfDate}
            </p>
          )}
        </>
      )}
    </Card>
  );
}
