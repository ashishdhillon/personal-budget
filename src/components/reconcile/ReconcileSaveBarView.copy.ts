export const RECONCILE_SAVE_BAR_VIEW_COPY = {
  incompleteNote: "The result is saved once every balance is entered.",
  notSaved: "Not saved yet",
  resultNowAvailable:
    "This month was saved without a result. Save to store the result from today's setup.",
  save: "Save month",
  saveConflict:
    "Nothing was saved, because this month has been saved again since you opened it. Make sure you're seeing the latest values before you save again.",
  saveError: "Couldn't save this month. Try again.",
  saved: (when: string) => `Saved ${when}`,
  saving: "Saving…",
  unsavedChanges: "Unsaved changes",
} as const;
