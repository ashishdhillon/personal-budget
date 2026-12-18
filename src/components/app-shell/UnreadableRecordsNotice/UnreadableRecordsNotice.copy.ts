export const UNREADABLE_RECORDS_COPY = {
  detail: "Nothing was changed or deleted.",
  heading: (count: number) =>
    count === 1
      ? "1 record couldn't be read, so some of your data may be missing."
      : `${String(count)} records couldn't be read, so some of your data may be missing.`,
} as const;
