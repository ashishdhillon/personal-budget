/**
 * The transaction table's actions cells, pinned to the card's right edge while
 * the table scrolls (#850). Each cell adds its own opaque background. The strip
 * at the left edge shows that other cells slide under the column; it is a
 * gradient because a collapsed-border table never paints a cell's box-shadow.
 * In a wide card (the card is the size container) the table fits, so the column
 * gets its full padding and no strip.
 */
export const PINNED_ACTIONS_CELL =
  "sticky right-0 px-1 py-3 before:pointer-events-none before:absolute before:inset-y-0 before:right-full before:w-2 before:bg-linear-to-l before:from-black/10 before:to-transparent @2xl:px-4 @2xl:before:hidden";
