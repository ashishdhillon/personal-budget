import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconcileDiscardChangesDialogView } from "@/components/reconcile/ReconcileDiscardChangesDialogView";
import { RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileDiscardChangesDialogView.copy";

afterEach(cleanup);

function renderDialog() {
  const onDiscard = vi.fn();
  const onStay = vi.fn();
  render(
    <ReconcileDiscardChangesDialogView
      month="2026-05"
      onDiscard={onDiscard}
      onStay={onStay}
      open
    />,
  );
  return { onDiscard, onStay };
}

describe("ReconcileDiscardChangesDialogView", () => {
  it("names the month with the changes", () => {
    renderDialog();
    expect(screen.getByText(COPY.description("2026-05"))).toBeDefined();
  });

  it("reports discarding the changes", () => {
    const { onDiscard } = renderDialog();
    fireEvent.click(screen.getByRole("button", { name: COPY.actionDiscard }));
    expect(onDiscard).toHaveBeenCalledOnce();
  });

  it("treats Escape as staying", () => {
    const { onStay } = renderDialog();
    fireEvent.keyDown(screen.getByRole("alertdialog"), { key: "Escape" });
    expect(onStay).toHaveBeenCalledOnce();
  });
});
