import { describe, expect, it } from "vitest";

import {
  type AnnuityForTotals,
  summarizeActiveAnnuities,
} from "@/lib/annuity-totals";

const now = new Date(2026, 5, 15);

function makeAnnuity(
  overrides: Partial<AnnuityForTotals> = {},
): AnnuityForTotals {
  return {
    durationMonths: 12,
    monthlyAmount: 420,
    startDate: new Date(2026, 0, 10),
    ...overrides,
  };
}

describe("summarizeActiveAnnuities", () => {
  it("adds up every annuity still being paid", () => {
    expect(
      summarizeActiveAnnuities(
        [makeAnnuity(), makeAnnuity({ monthlyAmount: 15.5 })],
        now,
      ),
    ).toEqual({ count: 2, monthlyTotal: 435.5 });
  });

  it("counts an annuity in its last month", () => {
    expect(
      summarizeActiveAnnuities(
        [makeAnnuity({ startDate: new Date(2025, 6, 10) })],
        now,
      ),
    ).toEqual({ count: 1, monthlyTotal: 420 });
  });

  it("leaves out an annuity whose term has just ended", () => {
    expect(
      summarizeActiveAnnuities(
        [
          makeAnnuity({ startDate: new Date(2025, 5, 10) }),
          makeAnnuity({ monthlyAmount: 15.5 }),
        ],
        now,
      ),
    ).toEqual({ count: 1, monthlyTotal: 15.5 });
  });

  it("always counts an annuity with no end date", () => {
    expect(
      summarizeActiveAnnuities(
        [
          makeAnnuity({
            durationMonths: undefined,
            startDate: new Date(2001, 0, 1),
          }),
        ],
        now,
      ),
    ).toEqual({ count: 1, monthlyTotal: 420 });
  });
});
