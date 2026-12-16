import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RECONCILE_DISCARD_CHANGES_DIALOG_VIEW_COPY as DIALOG_COPY } from "@/components/reconcile/ReconcileDiscardChangesDialogView.copy";
import { ReconcileMonthPickerView } from "@/components/reconcile/ReconcileMonthPickerView";
import { RECONCILE_MONTH_PICKER_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";

afterEach(cleanup);

function stepBackWithUnsavedChanges() {
  const onMonthChange = vi.fn();
  render(
    <ReconcileMonthPickerView
      hasUnsavedChanges
      month="2026-05"
      onMonthChange={onMonthChange}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: COPY.previousMonth }));
  return onMonthChange;
}

describe("ReconcileMonthPickerView — unsaved changes", () => {
  it("asks before changing month", () => {
    stepBackWithUnsavedChanges();
    expect(screen.getByRole("alertdialog").textContent).toContain(
      DIALOG_COPY.description("2026-05"),
    );
  });

  it("keeps the month until the user chooses", () => {
    expect(stepBackWithUnsavedChanges()).not.toHaveBeenCalled();
  });

  it("changes month once the changes are discarded", () => {
    const onMonthChange = stepBackWithUnsavedChanges();
    fireEvent.click(
      screen.getByRole("button", { name: DIALOG_COPY.actionDiscard }),
    );
    expect(onMonthChange).toHaveBeenCalledExactlyOnceWith("2026-04");
  });

  it("keeps the month when the user stays", () => {
    const onMonthChange = stepBackWithUnsavedChanges();
    fireEvent.click(
      screen.getByRole("button", { name: DIALOG_COPY.actionStay }),
    );
    expect(onMonthChange).not.toHaveBeenCalled();
  });

  it("closes when the user stays", async () => {
    stepBackWithUnsavedChanges();
    fireEvent.click(
      screen.getByRole("button", { name: DIALOG_COPY.actionStay }),
    );
    await waitFor(() => {
      expect(screen.queryByRole("alertdialog")).toBeNull();
    });
  });
});

describe("ReconcileMonthPickerView", () => {
  it("doesn't ask when nothing is unsaved", () => {
    render(
      <ReconcileMonthPickerView month="2026-05" onMonthChange={vi.fn()} />,
    );
    fireEvent.click(screen.getByRole("button", { name: COPY.nextMonth }));
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it.each([
    ["back over a year end", "2026-01", COPY.previousMonth, "2025-12"],
    ["forward over a year end", "2026-12", COPY.nextMonth, "2027-01"],
  ])("steps %s", (_name, month, button, expected) => {
    const onMonthChange = vi.fn();
    render(
      <ReconcileMonthPickerView month={month} onMonthChange={onMonthChange} />,
    );
    fireEvent.click(screen.getByRole("button", { name: button }));
    expect(onMonthChange).toHaveBeenCalledWith(expected);
  });

  it("can be disabled", () => {
    render(
      <ReconcileMonthPickerView
        disabled
        month="2026-05"
        onMonthChange={vi.fn()}
      />,
    );
    expect(
      screen
        .getAllByRole("button")
        .every((button) => button.hasAttribute("disabled")),
    ).toBe(true);
  });
});
