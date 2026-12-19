import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CREATE_ANNUITY_DIALOG_COPY } from "@/components/annuities/copy";
import { CreateAnnuityDialog } from "@/components/annuities/CreateAnnuityDialog";
import { AnnuityMonthlyMode } from "@/lib/firebase/schema/annuities";

afterEach(cleanup);

function fillLoanTerms({ duration }: { duration: string }) {
  fireEvent.click(screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeLoanButton));
  for (const [label, value] of [
    [CREATE_ANNUITY_DIALOG_COPY.nameLabel, "Endowment"],
    [CREATE_ANNUITY_DIALOG_COPY.presentValueLabel, "120000"],
    [CREATE_ANNUITY_DIALOG_COPY.annualRateLabel, "6"],
    [CREATE_ANNUITY_DIALOG_COPY.durationLabel, duration],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
}

describe("CreateAnnuityDialog integration", () => {
  it("calls onSubmit with derived monthly amount in pv mode", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    const onOpenChange = vi.fn();

    render(
      <CreateAnnuityDialog
        open={true}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
      />,
    );

    // Switch to pv mode
    fireEvent.click(
      screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeLoanButton),
    );

    // Fill in name
    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.nameLabel),
      { target: { value: "Car Loan" } },
    );

    // Fill in PV fields: $10,000 at 5% for 12 months → ~$856.07
    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.presentValueLabel),
      { target: { value: "10000" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.annualRateLabel),
      { target: { value: "5" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.durationLabel),
      { target: { value: "12" } },
    );

    fireEvent.click(screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalled();
    });

    const callArg = onSubmit.mock.calls[0]![0] as {
      annualRatePercent: number | undefined;
      durationMonths: number;
      monthlyAmount: number;
      monthlyMode: AnnuityMonthlyMode;
      name: string;
      presentValue: number | undefined;
    };
    expect(callArg.annualRatePercent).toBe(5);
    expect(callArg.durationMonths).toBe(12);
    expect(Math.round(callArg.monthlyAmount * 100) / 100).toBe(856.07);
    expect(callArg.monthlyMode).toBe(AnnuityMonthlyMode.PVDerived);
    expect(callArg.name).toBe("Car Loan");
    expect(callArg.presentValue).toBe(10000);
  });

  it("calls onSubmit with flat monthly amount in flat mode", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);

    render(
      <CreateAnnuityDialog
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );

    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.nameLabel),
      { target: { value: "Webflix" } },
    );
    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.monthlyAmountLabel),
      { target: { value: "15.99" } },
    );

    fireEvent.click(screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        annualRatePercent: undefined,
        durationMonths: undefined,
        monthlyAmount: 15.99,
        monthlyMode: AnnuityMonthlyMode.Flat,
        name: "Webflix",
        presentValue: undefined,
      });
    });
  });

  it("calculates an interest-only payment when the duration is blank", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(
      <CreateAnnuityDialog
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />,
    );
    fillLoanTerms({ duration: "" });
    fireEvent.click(screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton));

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        annualRatePercent: 6,
        durationMonths: undefined,
        monthlyAmount: 600,
        monthlyMode: AnnuityMonthlyMode.PVDerived,
        name: "Endowment",
        presentValue: 120000,
      });
    });
  });

  it.each(["0", "0x10", "12.5", "6e"])(
    "refuses a duration of %s",
    (duration) => {
      const onSubmit = vi.fn();
      render(
        <CreateAnnuityDialog
          open={true}
          onOpenChange={vi.fn()}
          onSubmit={onSubmit}
        />,
      );
      fillLoanTerms({ duration });
      fireEvent.click(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton),
      );
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.durationInvalidError),
      ).toBeDefined();
      expect(onSubmit).not.toHaveBeenCalled();
    },
  );

  it("drops the duration error once the duration is cleared", () => {
    render(
      <CreateAnnuityDialog
        open={true}
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
      />,
    );
    fillLoanTerms({ duration: "0" });
    fireEvent.click(screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton));
    fireEvent.change(
      screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.durationLabel),
      { target: { value: "" } },
    );
    expect(
      screen.queryByText(CREATE_ANNUITY_DIALOG_COPY.durationInvalidError),
    ).toBeNull();
  });
});
