export const RECONCILE_FIELD_SAVE_VIEW_COPY = {
  failed: "Not saved",
  pending: "Not saved yet",
  retry: (field: string) => `Retry saving ${field}`,
  saved: "Saved",
  saving: "Saving",
} as const;
