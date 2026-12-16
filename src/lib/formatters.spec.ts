import { describe, expect, it } from "vitest";

import { currencyFormatter, formatCalendarDay } from "@/lib/formatters";

describe("currencyFormatter — shared USD formatter", () => {
  it("formats a whole dollar amount in en-US USD style", () => {
    expect(currencyFormatter.format(1000)).toBe("$1,000.00");
  });

  it("formats a decimal amount correctly", () => {
    expect(currencyFormatter.format(10000.5)).toBe("$10,000.50");
  });

  it("formats zero correctly", () => {
    expect(currencyFormatter.format(0)).toBe("$0.00");
  });
});

describe("formatCalendarDay", () => {
  it("writes the stored day, whatever the reader's timezone", () => {
    expect(formatCalendarDay("2026-03-01")).toBe("Mar 1, 2026");
  });
});
