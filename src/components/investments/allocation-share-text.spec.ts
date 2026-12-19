import { describe, expect, it } from "vitest";

import { allocationShareText } from "@/components/investments/allocation-share-text";
import { TARGET_ALLOCATION_COPY } from "@/components/investments/copy";

const share = { deviation: 2.5, percent: 62.5 };

describe("allocationShareText", () => {
  it("sets the share against its target when every holding is covered", () => {
    expect(
      allocationShareText({
        compareWithTarget: true,
        month: "November 2026",
        share,
      }),
    ).toBe(TARGET_ALLOCATION_COPY.current(62.5, 2.5));
  });

  it("gives the share alone when only some holdings are covered", () => {
    expect(
      allocationShareText({
        compareWithTarget: false,
        month: "November 2026",
        share,
      }),
    ).toBe(TARGET_ALLOCATION_COPY.currentOnly(62.5));
  });

  it("says when the holding has no balance for the month", () => {
    expect(
      allocationShareText({
        compareWithTarget: false,
        month: "November 2026",
        share: undefined,
      }),
    ).toBe(TARGET_ALLOCATION_COPY.noBalance("November 2026"));
  });

  it("is undefined when no month has been saved", () => {
    expect(
      allocationShareText({
        compareWithTarget: false,
        month: undefined,
        share: undefined,
      }),
    ).toBeUndefined();
  });
});
