import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AddExpenseDialog } from "@/components/ledger-transactions/AddExpenseDialog";
import { ADD_EXPENSE_DIALOG_COPY } from "@/components/ledger-transactions/AddExpenseDialog.copy";

const originalTZ = process.env["TZ"];

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  if (originalTZ === undefined) delete process.env["TZ"];
  else process.env["TZ"] = originalTZ;
});

function freezeClock(timeZone: string, now: string) {
  process.env["TZ"] = timeZone;
  vi.useFakeTimers({ toFake: ["Date"], now: new Date(now) });
}

describe("AddExpenseDialog — dates", () => {
  it("defaults the date to the local day in a timezone behind UTC", () => {
    // 7pm on Dec 14 in Los Angeles, already Dec 15 in UTC.
    freezeClock("America/Los_Angeles", "2026-12-15T03:00:00Z");
    render(
      <AddExpenseDialog
        open={true}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
        isSubmitting={false}
      />,
    );
    const dateInput = screen.getByLabelText(ADD_EXPENSE_DIALOG_COPY.dateLabel);
    expect((dateInput as HTMLInputElement).value).toBe("2026-12-14");
  });

  it("submits the local day on a New York evening without shifting it", async () => {
    // 9pm on Dec 15 in New York, already Dec 16 in UTC.
    freezeClock("America/New_York", "2026-12-16T02:00:00Z");
    const mockSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AddExpenseDialog
        open={true}
        onSubmit={mockSubmit}
        onClose={vi.fn()}
        isSubmitting={false}
      />,
    );
    fireEvent.change(
      screen.getByLabelText(ADD_EXPENSE_DIALOG_COPY.amountLabel),
      { target: { value: "42.50" } },
    );
    fireEvent.change(
      screen.getByLabelText(ADD_EXPENSE_DIALOG_COPY.descriptionLabel),
      { target: { value: "Dinner" } },
    );
    fireEvent.click(screen.getByText(ADD_EXPENSE_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ date: "2026-12-15" }),
      );
    });
  });
});
