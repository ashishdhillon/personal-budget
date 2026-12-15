export const RECONCILE_SAVE_BAR_VIEW_COPY = {
  incompleteNote:
    "Until every value is entered, this month is saved without a result.",
  notSaved: "Not saved yet",
  removesResult:
    "These values don't give a result yet, so saving now removes the result this month was saved with.",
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
