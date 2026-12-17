import { describe, expect, it } from "vitest";

import {
  currencyAmountFormatter,
  currencyFormatter,
  formatCurrency,
} from "@/lib/formatters";

describe("currencyAmountFormatter", () => {
  it("formats an amount with cents and no currency symbol", () => {
    expect(currencyAmountFormatter.format(1200.5)).toBe("1,200.50");
  });
});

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

describe("formatCurrency", () => {
  it("writes a negative amount with a true minus sign", () => {
    expect(formatCurrency(-1500)).toBe("−$1,500.00");
  });

  it("writes a positive amount unsigned", () => {
    expect(formatCurrency(1500)).toBe("$1,500.00");
  });
});
