import { describe, expect, it } from "vitest";

import { goalBarParts, goalBarSegments } from "@/components/goals/goal-bar";

describe("goalBarParts", () => {
  it("is funded and the track below the target when nothing is ahead", () => {
    expect(goalBarParts({ coveredAmount: 1200, spentAmount: 0 }, 3000)).toEqual(
      { funded: 1200, owed: 0, owedPastTarget: 0, unfunded: 1800 },
    );
  });

  it("shows spending ahead of the funding as its own part, below the target", () => {
    // $900 funded, then a $3,000 purchase against a $9,000 target.
    expect(
      goalBarParts({ coveredAmount: 900, spentAmount: 3000 }, 9000),
    ).toEqual({ funded: 900, owed: 2100, owedPastTarget: 0, unfunded: 6000 });
  });

  it("splits spending ahead of the funding at the target", () => {
    expect(
      goalBarParts({ coveredAmount: 400, spentAmount: 1500 }, 1000),
    ).toEqual({ funded: 400, owed: 600, owedPastTarget: 500, unfunded: 0 });
  });

  it("runs funding past the target once it covers everything spent", () => {
    expect(
      goalBarParts({ coveredAmount: 1500, spentAmount: 1500 }, 1000),
    ).toEqual({ funded: 1500, owed: 0, owedPastTarget: 0, unfunded: 0 });
  });

  it("runs funding past the target ahead of the spending beyond it", () => {
    expect(
      goalBarParts({ coveredAmount: 1200, spentAmount: 1500 }, 1000),
    ).toEqual({ funded: 1200, owed: 0, owedPastTarget: 300, unfunded: 0 });
  });

  it("counts unspent funding as funded, below the target", () => {
    expect(
      goalBarParts({ coveredAmount: 900, spentAmount: 400 }, 3000),
    ).toEqual({ funded: 900, owed: 0, owedPastTarget: 0, unfunded: 2100 });
  });
});

describe("goalBarSegments", () => {
  it("uses the funded percent within the target", () => {
    expect(
      goalBarSegments(
        { coveredAmount: 1199.999, fundedPercent: 39, spentAmount: 0 },
        3000,
      ).funded,
    ).toBe(39);
  });

  it("spans the bar to what was spent past the target", () => {
    expect(
      goalBarSegments(
        { coveredAmount: 400, fundedPercent: 27, spentAmount: 2000 },
        1000,
      ),
    ).toEqual({ funded: 20, owed: 30, owedPastTarget: 50 });
  });

  it("measures owed spending against the target within it", () => {
    expect(
      goalBarSegments(
        { coveredAmount: 900, fundedPercent: 10, spentAmount: 3000 },
        9000,
      ).owed,
    ).toBeCloseTo(23.33, 2);
  });

  it("fills a funded goal with no target and purchases in blue", () => {
    expect(
      goalBarSegments(
        { coveredAmount: 40, fundedPercent: 100, spentAmount: 40 },
        0,
      ),
    ).toEqual({ funded: 100, owed: 0, owedPastTarget: 0 });
  });

  it("is empty for a goal with no target and nothing spent", () => {
    expect(
      goalBarSegments(
        { coveredAmount: 0, fundedPercent: 0, spentAmount: 0 },
        0,
      ),
    ).toEqual({ funded: 0, owed: 0, owedPastTarget: 0 });
  });
});
