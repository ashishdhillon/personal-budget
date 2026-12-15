import type { MouseEvent } from "react";

/**
 * Makes a whole desktop ledger row open its ledger by forwarding clicks to the
 * row's one link (marked `data-row-link`). The mobile item stretches its link
 * over the item instead; a stretched link inside a <tr> is unreliable in
 * Safari, so the table row forwards clicks.
 *
 * A click is ignored when it lands on a link, button or input, in the actions
 * cell (`data-row-actions`), outside the row's DOM (clicks from portalled
 * dialogs and menus bubble through React), or when it ends a text selection.
 */
function rowLink(
  event: MouseEvent<HTMLTableRowElement>,
): HTMLAnchorElement | undefined {
  const row = event.currentTarget;
  const target = event.target;
  if (!(target instanceof Element) || !row.contains(target)) return undefined;
  if (target.closest("a, button, input, [data-row-actions]")) return undefined;
  if (window.getSelection()?.toString()) return undefined;
  return row.querySelector<HTMLAnchorElement>("a[data-row-link]") ?? undefined;
}

/** Clicks the row's link, keeping modifier keys so Cmd/Ctrl-click opens a new tab. */
export function openLedgerFromRow(event: MouseEvent<HTMLTableRowElement>) {
  rowLink(event)?.dispatchEvent(
    new globalThis.MouseEvent("click", {
      altKey: event.altKey,
      bubbles: true,
      cancelable: true,
      ctrlKey: event.ctrlKey,
      metaKey: event.metaKey,
      shiftKey: event.shiftKey,
    }),
  );
}

/** Opens the row's ledger in a new tab on a middle click. */
export function openLedgerFromRowInNewTab(
  event: MouseEvent<HTMLTableRowElement>,
) {
  if (event.button !== 1) return;
  const link = rowLink(event);
  if (link) window.open(link.href, "_blank", "noopener");
}
