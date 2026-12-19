export const DATA_BACKUP_COPY = {
  description:
    "Download everything stored in your account as one JSON file, exactly as it is saved. Keep it as a snapshot of your data.",
  exportButton: "Export my data",
  exported: (filename: string) => `Your export is downloading as ${filename}.`,
  exportError: "The export could not be downloaded. Please try again.",
  exporting: "Exporting…",
  exportTooLarge:
    "Your data is over the 4 MB export limit, so trying again won't help.",
  title: "Your data",
} as const;
