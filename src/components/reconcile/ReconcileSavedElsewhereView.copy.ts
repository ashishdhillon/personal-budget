export const RECONCILE_SAVED_ELSEWHERE_VIEW_COPY = {
  actionKeepEdits: "Keep my changes",
  actionKeepValues: "Keep the values here",
  actionUseSaved: "Use the saved values",
  blank: "blank",
  changesHeading: "What's different",
  heading: "This month was saved somewhere else",
  headingUnconfirmed: "Your last save couldn't be confirmed",
  hint: "It was saved in another tab or on another device while you were changing values here. Keep your changes and take every other value from that version, or use that version and lose your changes. You can change values again once you've chosen.",
  hintUnconfirmed:
    "Some values on this page differ from the saved ones, which may be from that save or from another tab or device. If you keep the values here, they replace every saved value listed below when you save. If you use the saved values, you lose the ones here. You can change values again once you've chosen.",
  savedAt: (when: string) => `Saved ${when}`,
  statementBalance: (card: string) => `${card} statement balance`,
  totalBalance: (card: string) => `${card} total balance`,
  valueChange: (label: string, entered: string, saved: string) =>
    `${label}: ${entered} here, ${saved} in the saved version`,
} as const;
