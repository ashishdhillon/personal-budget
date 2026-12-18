export const UNREADABLE_RECORDS_COPY = {
  detail: "Reading your data didn't change or delete anything.",
  heading: (count: number) =>
    count === 1
      ? "1 record couldn't be read, so some of your data may be missing."
      : `${String(count)} records couldn't be read, so some of your data may be missing.`,
} as const;
