export const EXPENSE_SUMMARY_COPY = {
  chargedTo: (cardName: string) => `Charged to ${cardName}`,
  chargedToUnknownCard: "Charged to a card",
  detail: (countsAs: string, typicalAmount: string) =>
    `${countsAs} · ${typicalAmount}`,
} as const;
