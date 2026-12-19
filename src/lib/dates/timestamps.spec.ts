import { describe, expect, it } from "vitest";

import {
  formatIsoTimestamp,
  formatLocalFilenameTimestamp,
  formatUtcFilenameTimestamp,
  parseIsoTimestamp,
} from "@/lib/dates/timestamps";

describe("formatLocalFilenameTimestamp", () => {
  it("writes the local day, hour and minute with no colons", () => {
    expect(formatLocalFilenameTimestamp(new Date(2026, 11, 17, 14, 32))).toBe(
      "2026-12-17-1432",
    );
  });

  it("pads a single-digit hour and minute", () => {
    expect(formatLocalFilenameTimestamp(new Date(2026, 0, 5, 7, 3))).toBe(
      "2026-01-05-0703",
    );
  });
});

describe("formatUtcFilenameTimestamp", () => {
  it("writes the UTC day, hour and minute with a Z and no colons", () => {
    expect(
      formatUtcFilenameTimestamp(new Date(Date.UTC(2026, 11, 17, 22, 32, 45))),
    ).toBe("2026-12-17-2232Z");
  });
});

describe("formatIsoTimestamp", () => {
  it("writes the instant as a UTC ISO 8601 timestamp", () => {
    expect(formatIsoTimestamp(new Date(Date.UTC(2026, 0, 5, 18)))).toBe(
      "2026-01-05T18:00:00.000Z",
    );
  });
});

describe("parseIsoTimestamp", () => {
  it("reads the instant an ISO 8601 timestamp names", () => {
    expect(parseIsoTimestamp("2026-01-05T18:00:00.000Z").getTime()).toBe(
      Date.UTC(2026, 0, 5, 18),
    );
  });
});
