"use client";

import { useState } from "react";

import { CLOSED_GOAL_NOTICE_COPY as COPY } from "@/components/goal-purchase/copy";
import { ReopenGoalDialog } from "@/components/goal-purchase/ReopenGoalDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCalendarDay } from "@/lib/calendar-day";

export interface ClosedGoalNoticeProps {
  /** The day the goal closed, as `YYYY-MM-DD`. */
  closedAt: string;
  /**
   * The amount of the purchase reopening cancels, for a single-purchase goal:
   * reopening then asks first (`ReopenGoalDialog`).
   */
  cancelledPurchaseAmount?: number;
  onReopen: () => Promise<void> | void;
}

/** Says when a goal closed, and offers to reopen it. */
export function ClosedGoalNotice({
  closedAt,
  cancelledPurchaseAmount,
  onReopen,
}: ClosedGoalNoticeProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | undefined>();

  async function handleReopen() {
    if (isSubmitting) return;
    setSubmitError(undefined);
    setIsSubmitting(true);
    try {
      await onReopen();
    } catch {
      setSubmitError(COPY.submitError);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card>
      <CardContent className="flex flex-wrap items-center justify-between gap-3 pt-6">
        <div className="flex flex-col gap-1">
          <p className="font-medium">
            {COPY.closedOn(formatCalendarDay(closedAt))}
          </p>
          <p className="text-sm text-muted-foreground">
            {cancelledPurchaseAmount === undefined
              ? COPY.reopenHint
              : COPY.reopenCancelsPurchaseHint}
          </p>
          {submitError !== undefined && (
            <p role="alert" className="text-sm text-destructive">
              {submitError}
            </p>
          )}
        </div>
        {cancelledPurchaseAmount === undefined ? (
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={() => {
              void handleReopen();
            }}
          >
            {COPY.reopenButton}
          </Button>
        ) : (
          <ReopenGoalDialog
            purchaseAmount={cancelledPurchaseAmount}
            onReopen={onReopen}
          />
        )}
      </CardContent>
    </Card>
  );
}
