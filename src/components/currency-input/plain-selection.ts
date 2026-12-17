/** A text selection, as `[selectionStart, selectionEnd]`. */
export type SelectionRange = readonly [number, number];

function plainOffset(formatted: string, plain: string, offset: number) {
  // Every character but a thousands separator carries over to the plain text;
  // the formatted text's trailing cents may run past its end.
  const carried = formatted.slice(0, offset).replaceAll(",", "").length;
  return Math.min(carried, plain.length);
}

/**
 * Where a selection in an amount's formatted text ("1,250.00") falls in its
 * plain text ("1250"), so focusing the input keeps what the browser selected:
 * all of it after Tab, so typing replaces the amount, or the caret where a
 * click put it.
 */
export function plainSelection(
  formatted: string,
  plain: string,
  [start, end]: SelectionRange,
): SelectionRange {
  return [
    plainOffset(formatted, plain, start),
    plainOffset(formatted, plain, end),
  ];
}
