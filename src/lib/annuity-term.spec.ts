import { describe, expect, it } from "vitest";

import { monthsRemaining } from "@/lib/annuity-term";

const startDate = new Date(2025, 2, 31);

describe("monthsRemaining", () => {
  it("counts the whole term in the first month", () => {
    expect(
      monthsRemaining({ durationMonths: 12, startDate }, new Date(2025, 2, 31)),
    ).toBe(12);
  });

  it("is 1 in the last month of the term", () => {
    expect(
      monthsRemaining({ durationMonths: 12, startDate }, new Date(2026, 1, 28)),
    ).toBe(1);
  });

  it("is 0 from the first day of the month after the term", () => {
    expect(
      monthsRemaining({ durationMonths: 12, startDate }, new Date(2026, 2, 1)),
    ).toBe(0);
  });

  it("stays 0 long after the term", () => {
    expect(
      monthsRemaining({ durationMonths: 12, startDate }, new Date(2030, 0, 1)),
    ).toBe(0);
  });

  it("is the whole term before the start date", () => {
    expect(
      monthsRemaining({ durationMonths: 12, startDate }, new Date(2024, 0, 1)),
    ).toBe(12);
  });

  it("is undefined with no end date", () => {
    expect(
      monthsRemaining(
        { durationMonths: undefined, startDate },
        new Date(2030, 0, 1),
      ),
    ).toBeUndefined();
  });
});
