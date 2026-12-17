export const RECONCILE_CLOSED_MONTH_VIEW_COPY = {
  closedOn: (date: string) => `Closed ${date}`,
  inputsHeading: "Inputs",
  nothingEntered: (month: string) =>
    `Nothing was entered for ${month}, and it has ended, so it can no longer be changed.`,
  unshowable: (month: string) =>
    `${month} has closed, so it can no longer be changed, but its record can't be shown right now.`,
} as const;
