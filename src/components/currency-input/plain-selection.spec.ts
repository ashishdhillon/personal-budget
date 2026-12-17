import { describe, expect, it } from "vitest";

import { plainSelection } from "@/components/currency-input/plain-selection";

describe("plainSelection", () => {
  it("keeps a whole selection whole", () => {
    expect(plainSelection("1,250.00", "1250", [0, 8])).toEqual([0, 4]);
  });

  it("moves a caret past a thousands separator back by one", () => {
    expect(plainSelection("1,250.75", "1250.75", [3, 3])).toEqual([2, 2]);
  });

  it("keeps a caret before any separator where it is", () => {
    expect(plainSelection("1,250.75", "1250.75", [1, 1])).toEqual([1, 1]);
  });

  it("puts a caret in trailing cents at the end of the plain text", () => {
    expect(plainSelection("1,250.00", "1250", [7, 7])).toEqual([4, 4]);
  });

  it("maps a selection across several separators", () => {
    expect(plainSelection("1,234,567.80", "1234567.8", [2, 9])).toEqual([1, 7]);
  });
});
