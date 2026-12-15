export const GOAL_KIND_FIELD_COPY = {
  label: "Purchases",
  multiHint: "Stays open for more purchases until you close it.",
  multiOption: "Several purchases",
  singleHint: "Closes once its purchase is recorded.",
  singleLockedHint:
    "It has purchases already, so it can't go back to a single purchase.",
  singleOption: "One purchase",
} as const;
