import { describe, expect, it } from "vitest";

import { formatIsoTimestamp, parseIsoTimestamp } from "@/lib/dates/timestamps";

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
