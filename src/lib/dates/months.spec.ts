import { describe, expect, it } from "vitest";

import {
  formatIsoMonthLong,
  formatLocalIsoMonth,
  isIsoMonth,
  shiftIsoMonth,
} from "@/lib/dates/months";

describe("isIsoMonth", () => {
  it("accepts a YYYY-MM month", () => {
    expect(isIsoMonth("2026-09")).toBe(true);
  });

  it("rejects month 13", () => {
    expect(isIsoMonth("2026-13")).toBe(false);
  });

  it("rejects a day", () => {
    expect(isIsoMonth("2026-09-01")).toBe(false);
  });
});

describe("formatLocalIsoMonth", () => {
  it("writes the local calendar month, zero-padded", () => {
    expect(formatLocalIsoMonth(new Date(2026, 8, 30, 23, 30))).toBe("2026-09");
  });
});

describe("shiftIsoMonth", () => {
  it("moves forward across a year boundary", () => {
    expect(shiftIsoMonth("2026-12", 1)).toBe("2027-01");
  });

  it("moves backward across a year boundary", () => {
    expect(shiftIsoMonth("2026-01", -2)).toBe("2025-11");
  });
});

describe("formatIsoMonthLong", () => {
  it("writes the month out in full", () => {
    expect(formatIsoMonthLong("2026-11")).toBe("November 2026");
  });
});
