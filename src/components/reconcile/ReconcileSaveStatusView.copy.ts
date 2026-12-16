export const RECONCILE_SAVE_STATUS_VIEW_COPY = {
  lastUpdated: (when: string) => `Last updated ${when}`,
  notEntered: "Nothing entered for this month yet.",
  saved: "Saved",
  saving: "Saving…",
} as const;
