import { describe, expect, it } from "vitest";

import { selectionBeforeEdit } from "@/components/currency-input/selection-before-edit";

describe("selectionBeforeEdit", () => {
  it.each([
    ["a replaced whole amount", "115", "-", 1, [0, 3]],
    ["a replaced middle part", "1234.50", "1x.50", 2, [1, 4]],
    ["a replaced end", "1234.50", "1234x", 5, [4, 7]],
    ["a caret in the middle", "1234.51", "1234x.51", 5, [4, 4]],
    ["a caret at the end", "12.34", "12.345", 6, [5, 5]],
    ["a caret at the start", "115", "-115", 1, [0, 0]],
    ["a caret before the same digit", "12.34", "12.344", 5, [4, 4]],
    ["an empty input", "", "x", 1, [0, 0]],
  ])("finds %s", (_name, before, after, caret, expected) => {
    expect(selectionBeforeEdit(before, after, caret)).toEqual(expected);
  });
});
