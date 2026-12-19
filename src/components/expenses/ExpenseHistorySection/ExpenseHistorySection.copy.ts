export const EXPENSE_HISTORY_SECTION_COPY = {
  average: "Average",
  averageWithoutEstimates: "Average without estimates",
  chargedToCard:
    "This expense is charged to a card, so Reconcile doesn't record its amount.",
  empty: "Nothing recorded on Reconcile in the past 12 months.",
  estimatedHint:
    "No amount was entered, so the month counted the expected amount.",
  estimatedMarker: "est.",
  loadError: "Couldn't load the history. Refresh the page to try again.",
  loading: "Loading history…",
  noAmount: "—",
  noAmountLabel: "No amount recorded",
  recordedAs: (name: string) => `Recorded as “${name}”`,
  title: "History",
} as const;
