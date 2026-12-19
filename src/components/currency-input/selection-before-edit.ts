import type { SelectionRange } from "@/components/currency-input/plain-selection";

/**
 * What was selected in `before` when an edit turned it into `after`, leaving
 * the caret at `caret`, just past what was entered. Undoing the edit can then
 * restore the selection too: with only a caret, the next digit would be added
 * to an amount it was meant to replace. Exact for one typed character; longer
 * text that starts like what it replaced can find a shorter selection.
 */
export function selectionBeforeEdit(
  before: string,
  after: string,
  caret: number,
): SelectionRange {
  // Everything past the caret was there before the edit, so it marks where the
  // selection ended; everything up to the first difference, where it began.
  const end = Math.max(0, before.length - (after.length - caret));
  let start = 0;
  while (start < end && start < caret && before[start] === after[start]) {
    start += 1;
  }
  return [start, end];
}
