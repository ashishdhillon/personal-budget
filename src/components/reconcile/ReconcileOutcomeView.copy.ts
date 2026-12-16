import { INVESTMENTS_VIEW_COPY } from "@/components/investments/copy";

export const RECONCILE_OUTCOME_VIEW_COPY = {
  noLedgers: INVESTMENTS_VIEW_COPY.noLedgers,
  refreshFailed:
    "Couldn't refresh this month's figures, so they may be out of date. Reload the page to try again.",
} as const;
