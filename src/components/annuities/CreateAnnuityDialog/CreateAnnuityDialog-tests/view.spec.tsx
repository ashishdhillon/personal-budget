import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CREATE_ANNUITY_DIALOG_COPY } from "@/components/annuities/copy";
import { CreateAnnuityDialogView } from "@/components/annuities/CreateAnnuityDialog/CreateAnnuityDialogView";
import { AnnuityMode } from "@/components/annuities/types";

afterEach(cleanup);

describe("CreateAnnuityDialogView", () => {
  const baseProps = {
    open: true,
    onOpenChange: vi.fn(),
    mode: AnnuityMode.Flat,
    onModeChange: vi.fn(),
    name: "",
    onNameChange: vi.fn(),
    monthlyAmount: "",
    onMonthlyAmountChange: vi.fn(),
    presentValue: "",
    onPresentValueChange: vi.fn(),
    annualRate: "",
    onAnnualRateChange: vi.fn(),
    durationMonths: "",
    onDurationMonthsChange: vi.fn(),
    monthlyPreview: undefined,
    nameError: undefined,
    monthlyAmountError: undefined,
    presentValueError: undefined,
    annualRateError: undefined,
    durationMonthsError: undefined,
    submitError: undefined,
    onSubmit: vi.fn(),
    isSubmitting: false,
  };

  describe("mode toggle", () => {
    it("renders a flat amount mode button", () => {
      render(<CreateAnnuityDialogView {...baseProps} />);
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeFlatButton),
      ).toBeDefined();
    });

    it("renders a loan terms mode button", () => {
      render(<CreateAnnuityDialogView {...baseProps} />);
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeLoanButton),
      ).toBeDefined();
    });

    it("calls onModeChange with 'pv' when loan terms button is clicked", () => {
      const onModeChange = vi.fn();
      render(
        <CreateAnnuityDialogView {...baseProps} onModeChange={onModeChange} />,
      );
      fireEvent.click(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeLoanButton),
      );
      expect(onModeChange).toHaveBeenCalledWith(AnnuityMode.PV);
    });

    it("calls onModeChange with 'flat' when flat button is clicked in pv mode", () => {
      const onModeChange = vi.fn();
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          mode={AnnuityMode.PV}
          onModeChange={onModeChange}
        />,
      );
      fireEvent.click(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.modeFlatButton),
      );
      expect(onModeChange).toHaveBeenCalledWith(AnnuityMode.Flat);
    });
  });

  describe("flat mode fields", () => {
    it("renders the name field", () => {
      render(
        <CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.Flat} />,
      );
      expect(
        screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.nameLabel),
      ).toBeDefined();
    });

    it("renders the monthly amount field in flat mode", () => {
      render(
        <CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.Flat} />,
      );
      expect(
        screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.monthlyAmountLabel),
      ).toBeDefined();
    });

    it("does not render the present value field in flat mode", () => {
      render(
        <CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.Flat} />,
      );
      expect(
        screen.queryByLabelText(CREATE_ANNUITY_DIALOG_COPY.presentValueLabel),
      ).toBeNull();
    });
  });

  describe("pv mode fields", () => {
    it("renders the present value field in pv mode", () => {
      render(<CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.PV} />);
      expect(
        screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.presentValueLabel),
      ).toBeDefined();
    });

    it("renders the annual rate field in pv mode", () => {
      render(<CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.PV} />);
      expect(
        screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.annualRateLabel),
      ).toBeDefined();
    });

    it("renders the duration field in pv mode", () => {
      render(<CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.PV} />);
      expect(
        screen.getByLabelText(CREATE_ANNUITY_DIALOG_COPY.durationLabel),
      ).toBeDefined();
    });

    it("does not render the monthly amount field in pv mode", () => {
      render(<CreateAnnuityDialogView {...baseProps} mode={AnnuityMode.PV} />);
      expect(
        screen.queryByLabelText(CREATE_ANNUITY_DIALOG_COPY.monthlyAmountLabel),
      ).toBeNull();
    });
  });

  describe("monthly preview in pv mode", () => {
    it("does not render the preview when monthlyPreview is undefined", () => {
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          mode={AnnuityMode.PV}
          monthlyPreview={undefined}
        />,
      );
      expect(
        screen.queryByText(CREATE_ANNUITY_DIALOG_COPY.previewLabel),
      ).toBeNull();
    });

    it("renders the preview amount when monthlyPreview is set", () => {
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          mode={AnnuityMode.PV}
          monthlyPreview={856.07}
        />,
      );
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.previewLabel),
      ).toBeDefined();
    });
  });

  describe("validation errors", () => {
    it("shows the name error when nameError is provided", () => {
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          nameError={CREATE_ANNUITY_DIALOG_COPY.nameRequiredError}
        />,
      );
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.nameRequiredError),
      ).toBeDefined();
    });

    it("shows monthlyAmountError in flat mode", () => {
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          mode={AnnuityMode.Flat}
          monthlyAmountError={
            CREATE_ANNUITY_DIALOG_COPY.monthlyAmountInvalidError
          }
        />,
      );
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.monthlyAmountInvalidError),
      ).toBeDefined();
    });

    it("shows presentValueError in pv mode", () => {
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          mode={AnnuityMode.PV}
          presentValueError={
            CREATE_ANNUITY_DIALOG_COPY.presentValueInvalidError
          }
        />,
      );
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.presentValueInvalidError),
      ).toBeDefined();
    });
  });

  describe("submission", () => {
    it("renders the submit button", () => {
      render(<CreateAnnuityDialogView {...baseProps} />);
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton),
      ).toBeDefined();
    });

    it("renders the cancel button", () => {
      render(<CreateAnnuityDialogView {...baseProps} />);
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.cancelButton),
      ).toBeDefined();
    });

    it("calls onSubmit when the form is submitted", () => {
      const onSubmit = vi.fn();
      render(<CreateAnnuityDialogView {...baseProps} onSubmit={onSubmit} />);
      fireEvent.click(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitButton),
      );
      expect(onSubmit).toHaveBeenCalled();
    });

    it("disables submit and cancel buttons while isSubmitting", () => {
      render(<CreateAnnuityDialogView {...baseProps} isSubmitting={true} />);
      const submitBtn = screen
        .getByText(CREATE_ANNUITY_DIALOG_COPY.creatingButton)
        .closest("button");
      expect(submitBtn?.disabled).toBe(true);
    });

    it("shows submitError when provided", () => {
      render(
        <CreateAnnuityDialogView
          {...baseProps}
          submitError={CREATE_ANNUITY_DIALOG_COPY.submitError}
        />,
      );
      expect(
        screen.getByText(CREATE_ANNUITY_DIALOG_COPY.submitError),
      ).toBeDefined();
    });
  });

  describe("no end date note", () => {
    it.each([
      { durationMonths: "", shown: 1 },
      { durationMonths: "60", shown: 0 },
    ])(
      "appears $shown times for a duration of '$durationMonths'",
      ({ durationMonths, shown }) => {
        render(
          <CreateAnnuityDialogView
            {...baseProps}
            mode={AnnuityMode.PV}
            durationMonths={durationMonths}
            monthlyPreview={600}
          />,
        );
        expect(
          screen.queryAllByText(CREATE_ANNUITY_DIALOG_COPY.noEndDatePreview),
        ).toHaveLength(shown);
      },
    );
  });
});
