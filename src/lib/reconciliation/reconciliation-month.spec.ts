import { describe, expect, it } from "vitest";

import {
  currentReconciliationMonth,
  formatReconciliationMonth,
  latestReconciliationMonth,
  shiftReconciliationMonth,
} from "@/lib/reconciliation/reconciliation-month";

describe("currentReconciliationMonth", () => {
  it("formats the given date's local month with a leading zero", () => {
    expect(currentReconciliationMonth(new Date(2026, 2, 15))).toBe("2026-03");
  });
});

describe("latestReconciliationMonth", () => {
  it("is the month after the given date's local month, over a year end", () => {
    expect(latestReconciliationMonth(new Date(2026, 11, 16))).toBe("2027-01");
  });
});

describe("shiftReconciliationMonth", () => {
  it("moves to the next month", () => {
    expect(shiftReconciliationMonth("2026-05", 1)).toBe("2026-06");
  });

  it("moves back into the previous year", () => {
    expect(shiftReconciliationMonth("2026-01", -1)).toBe("2025-12");
  });

  it("moves forward into the next year", () => {
    expect(shiftReconciliationMonth("2026-12", 1)).toBe("2027-01");
  });
});

describe("formatReconciliationMonth", () => {
  it("writes the month out in full", () => {
    expect(formatReconciliationMonth("2026-03")).toBe("March 2026");
  });

  it("keeps December in its own year", () => {
    expect(formatReconciliationMonth("2026-12")).toBe("December 2026");
  });
});
