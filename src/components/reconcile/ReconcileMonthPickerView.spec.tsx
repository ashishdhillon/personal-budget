import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconcileMonthPickerView } from "@/components/reconcile/ReconcileMonthPickerView";
import { RECONCILE_MONTH_PICKER_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";

afterEach(cleanup);

describe("ReconcileMonthPickerView", () => {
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
