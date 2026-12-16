import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  calendarDayMonth,
  calendarDayMonthIndex,
  calendarDayOf,
  calendarDaySchema,
  formatCalendarDay,
  isCalendarDay,
  todayCalendarDay,
} from "@/lib/calendar-day";

describe("isCalendarDay", () => {
  it.each(["2026-12-03", "2024-02-29", "0026-01-01"])("accepts %j", (day) => {
    expect(isCalendarDay(day)).toBe(true);
  });

  it.each([
    "",
    "2026-12-3",
    "2026-13-01",
    "2025-02-29",
    "2026-12-03T00:00:00.000Z",
    "December 3",
  ])("rejects %j", (day) => {
    expect(isCalendarDay(day)).toBe(false);
  });
});

describe("calendarDaySchema", () => {
  it("rejects a timestamp", () => {
    expect(calendarDaySchema.safeParse("2026-12-03T05:00:00Z").success).toBe(
      false,
    );
  });
});

describe("calendarDayMonthIndex", () => {
  it("counts a year as twelve months", () => {
    expect(
      calendarDayMonthIndex("2026-01-31") - calendarDayMonthIndex("2025-01-01"),
    ).toBe(12);
  });
});

describe("calendarDayMonth", () => {
  it("returns the YYYY-MM month", () => {
    expect(calendarDayMonth("2026-12-03")).toBe("2026-12");
  });
});

describe("in a timezone behind UTC", () => {
  let originalTZ: string | undefined;

  beforeEach(() => {
    originalTZ = process.env["TZ"];
    process.env["TZ"] = "America/Los_Angeles";
  });

  afterEach(() => {
    vi.useRealTimers();
    if (originalTZ === undefined) delete process.env["TZ"];
    else process.env["TZ"] = originalTZ;
  });

  it("calendarDayOf reads the local day, not the UTC day", () => {
    // 7pm on Dec 14 in Los Angeles is already Dec 15 in UTC.
    expect(calendarDayOf(new Date("2026-12-15T03:00:00Z"))).toBe("2026-12-14");
  });

  it("todayCalendarDay is the local today", () => {
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-15T03:00:00Z"),
    });
    expect(todayCalendarDay()).toBe("2026-12-14");
  });

  it("formatCalendarDay shows the same day", () => {
    expect(formatCalendarDay("2026-12-03")).toBe("Dec 3, 2026");
  });
});
