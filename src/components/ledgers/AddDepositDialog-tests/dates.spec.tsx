import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { AddDepositDialog } from "@/components/ledgers/AddDepositDialog";
import { ADD_DEPOSIT_DIALOG_COPY } from "@/components/ledgers/AddDepositDialog.copy";

afterEach(cleanup);

describe("AddDepositDialog — dates", () => {
  it("submits the picked day as a calendar day", async () => {
    const mockSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <AddDepositDialog
        open={true}
        onSubmit={mockSubmit}
        onOpenChange={vi.fn()}
        isSubmitting={false}
      />,
    );
    fireEvent.change(screen.getByLabelText(ADD_DEPOSIT_DIALOG_COPY.dateLabel), {
      target: { value: "2026-12-03" },
    });
    fireEvent.change(
      screen.getByLabelText(ADD_DEPOSIT_DIALOG_COPY.amountLabel),
      { target: { value: "150.00" } },
    );
    fireEvent.change(
      screen.getByLabelText(ADD_DEPOSIT_DIALOG_COPY.descriptionLabel),
      { target: { value: "Paycheck" } },
    );
    fireEvent.submit(document.querySelector("form")!);

    await waitFor(() => {
      expect(mockSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ date: "2026-12-03" }),
      );
    });
  });

  it("defaults the date to the local day in a timezone behind UTC", () => {
    const originalTZ = process.env["TZ"];
    process.env["TZ"] = "America/Los_Angeles";
    // 7pm on Dec 14 in Los Angeles, already Dec 15 in UTC.
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-15T03:00:00Z"),
    });
    try {
      render(
        <AddDepositDialog
          open={true}
          onSubmit={vi.fn()}
          onOpenChange={vi.fn()}
          isSubmitting={false}
        />,
      );
      const dateInput = screen.getByLabelText(
        ADD_DEPOSIT_DIALOG_COPY.dateLabel,
      );
      expect((dateInput as HTMLInputElement).value).toBe("2026-12-14");
    } finally {
      vi.useRealTimers();
      if (originalTZ === undefined) delete process.env["TZ"];
      else process.env["TZ"] = originalTZ;
    }
  });

  it("submits the local day on a New York evening without shifting it", async () => {
    const originalTZ = process.env["TZ"];
    process.env["TZ"] = "America/New_York";
    // 9pm on Dec 15 in New York, already Dec 16 in UTC.
    vi.useFakeTimers({
      toFake: ["Date"],
      now: new Date("2026-12-16T02:00:00Z"),
    });
    try {
      const mockSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <AddDepositDialog
          open={true}
          onSubmit={mockSubmit}
          onOpenChange={vi.fn()}
          isSubmitting={false}
        />,
      );
      fireEvent.change(
        screen.getByLabelText(ADD_DEPOSIT_DIALOG_COPY.amountLabel),
        { target: { value: "150.00" } },
      );
      fireEvent.change(
        screen.getByLabelText(ADD_DEPOSIT_DIALOG_COPY.descriptionLabel),
        { target: { value: "Paycheck" } },
      );
      fireEvent.submit(document.querySelector("form")!);

      await waitFor(() => {
        expect(mockSubmit).toHaveBeenCalledWith(
          expect.objectContaining({ date: "2026-12-15" }),
        );
      });
    } finally {
      vi.useRealTimers();
      if (originalTZ === undefined) delete process.env["TZ"];
      else process.env["TZ"] = originalTZ;
    }
  });
});
