export const EXPENSE_FIXED_FIELD_COPY = {
  hintFixed:
    "Reconcile uses this amount without asking for it. Turn this off for a bill that varies, such as electricity.",
  hintOnCard:
    "Reconcile doesn't use this amount while the expense is charged to a card.",
  hintVaries:
    "Reconcile asks for the amount each month. Turn this on for a bill that stays the same, such as rent.",
  label: "Same amount every month",
} as const;
