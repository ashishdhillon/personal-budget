import { INVESTMENTS_VIEW_COPY } from "@/components/investments/copy";

export const RECONCILE_OUTCOME_VIEW_COPY = {
  noLedgers: INVESTMENTS_VIEW_COPY.noLedgers,
  refreshFailed:
    "Couldn't refresh this month's figures, so they may be out of date. Reload the page to try again.",
  savedResultDiffers:
    "Showing the result saved for this month. With your current setup and today's calculation, it would be different.",
  saveToUpdate: "Save the month to update it to your current setup.",
} as const;
