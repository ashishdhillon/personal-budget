export const RESTORE_DATA_COPY = {
  chooseFileButton: "Restore from a file…",
  description:
    "Replace all of your data with an export file. Everything currently in your account is overwritten.",
  failure: {
    failed:
      "The restore didn't complete. Reload the page to check your data, then try again.",
    "not-an-export": "That file isn't a data export from this app.",
    "not-json": "That file isn't a data export: it isn't JSON.",
    "signed-out":
      "You've been signed out, so nothing was restored. Sign in again, then retry.",
    "too-large":
      "That file is too large to restore: your data has to stay under the 4 MB export limit.",
    unstorable:
      "That file has data the database can't store, so nothing was restored.",
    "unsupported-version":
      "That export is from a version of the app that can't be restored here.",
  },
  restored: (exportedAt: string) =>
    `Your data was restored from the export taken ${exportedAt}.`,
  restoring: "Restoring…",
  // Where an unstorable value is in the file, written as its path.
  unstorable: {
    "bad-key": (at: string) =>
      `The key ${at} contains . # $ / [ ], a control character or a broken character, or is longer than 768 bytes.`,
    "bad-month": (at: string) => `${at} isn't a YYYY-MM month.`,
    "not-a-number": (at: string) => `${at} isn't a finite number.`,
    "not-json": (at: string) => `${at} isn't a JSON value.`,
    "path-too-long": (at: string) =>
      `The path to ${at} is longer than the database allows.`,
    "too-deep": (at: string) =>
      `${at} is nested deeper than the database allows.`,
  },
} as const;
