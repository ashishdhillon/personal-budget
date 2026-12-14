export const RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY = {
  actionDiscard: "Discard changes",
  actionStay: "Stay",
  description: (month: string) =>
    `You changed values for ${month} and haven't saved them. Changing month discards them.`,
  title: "Discard unsaved changes?",
} as const;
