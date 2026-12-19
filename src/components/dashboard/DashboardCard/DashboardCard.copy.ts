export const DASHBOARD_CARD_COPY = {
  loadError: (title: string) => `Couldn't load ${title}. Refresh to try again.`,
  loading: (title: string) => `Loading ${title}`,
  outOfDate: "Couldn't refresh, so these figures may be out of date.",
} as const;
