"use client";

import { TriangleAlert } from "lucide-react";

import { OVERSPENT_LABEL_COPY } from "@/components/ledgers/copy";
import { cn } from "@/lib/utils";

export interface OverspentLabelProps {
  className?: string;
}

/**
 * Marks an overspent ledger in words and with an icon, so the state never
 * rests on the red of its negative balance alone.
 */
export function OverspentLabel({ className }: OverspentLabelProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-destructive/40 px-2 py-0.5 text-xs font-medium text-destructive",
        className,
      )}
    >
      <TriangleAlert aria-hidden="true" className="size-3" />
      {OVERSPENT_LABEL_COPY.label}
    </span>
  );
}
