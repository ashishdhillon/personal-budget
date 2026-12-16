"use client";

import { useEffect, useRef, useState } from "react";

import type { EditedValue } from "@/components/reconcile/edited-values";
import { RECONCILE_SAVED_ELSEWHERE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSavedElsewhereView.copy";
import { Button } from "@/components/ui/button";
import { dateTimeFormatter } from "@/lib/dates";
import { currencyFormatter } from "@/lib/formatters";

export interface ReconcileSavedElsewhereViewProps {
  /** The values the user can keep, which differ from the saved ones. */
  changes: EditedValue[];
  onKeepEdits: () => void;
  onUseSaved: () => void;
  /** When the other copy was saved. */
  savedAt?: Date;
  /** A save from here failed but may still be what was saved. */
  saveUnconfirmed?: boolean;
}

function formatAmount(amount: number | undefined): string {
  return amount === undefined ? COPY.blank : currencyFormatter.format(amount);
}

/**
 * Asks which values to keep when the saved month is newer than the values here.
 * The inputs are locked until the user chooses, so this stays in view while
 * scrolling and takes the focus, then gives it back.
 */
export function ReconcileSavedElsewhereView({
  changes,
  onKeepEdits,
  onUseSaved,
  savedAt,
  saveUnconfirmed = false,
}: ReconcileSavedElsewhereViewProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Read while first rendering: by the time an effect runs, the input is locked
  // and the browser has taken the focus from it.
  const [previous] = useState(() => document.activeElement);

  useEffect(() => {
    // An open dialog keeps the focus: this is behind it.
    if (previous?.closest('[role="dialog"], [role="alertdialog"]')) return;
    // Not a button, so a key pressed while typing can't choose.
    containerRef.current?.focus();
    return () => {
      if (previous instanceof HTMLElement) previous.focus();
    };
  }, [previous]);

  return (
    <div
      ref={containerRef}
      role="alert"
      tabIndex={-1}
      className="sticky top-4 z-10 max-h-[75dvh] space-y-3 overflow-y-auto rounded-md border border-destructive bg-background p-3"
    >
      <div className="space-y-1 text-sm">
        <p className="font-medium">
          {saveUnconfirmed ? COPY.headingUnconfirmed : COPY.heading}
        </p>
        <p className="text-muted-foreground">
          {saveUnconfirmed ? COPY.hintUnconfirmed : COPY.hint}
        </p>
        {savedAt !== undefined && (
          <p className="text-muted-foreground">
            {COPY.savedAt(dateTimeFormatter.format(savedAt))}
          </p>
        )}
      </div>
      <div className="space-y-1 text-sm">
        <p className="font-medium">{COPY.changesHeading}</p>
        <ul className="list-disc pl-5">
          {changes.map(({ entered, id, label, saved }) => (
            <li key={id}>
              {COPY.valueChange(
                label,
                formatAmount(entered),
                formatAmount(saved),
              )}
            </li>
          ))}
        </ul>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="button" variant="outline" onClick={onKeepEdits}>
          {saveUnconfirmed ? COPY.actionKeepValues : COPY.actionKeepEdits}
        </Button>
        <Button type="button" variant="outline" onClick={onUseSaved}>
          {COPY.actionUseSaved}
        </Button>
      </div>
    </div>
  );
}
