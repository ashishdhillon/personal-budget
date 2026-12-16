import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY as COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";

afterEach(cleanup);

function renderForm(onSubmit = vi.fn()) {
  render(
    <GoalPurchaseForm
      defaultAmount={500}
      ledgerCashBalance={10000}
      ledgerName="Travel"
      onSubmit={onSubmit}
    />,
  );
}

describe("GoalPurchaseForm — layout", () => {
  it("heads the form as recording a purchase", () => {
    renderForm();
    expect(screen.getByText(COPY.title)).toBeDefined();
  });

  it("offers a multi-line notes field", () => {
    renderForm();
    expect(screen.getByLabelText(COPY.notesLabel).tagName).toBe("TEXTAREA");
  });
});

describe("GoalPurchaseForm — summary and notes", () => {
  it("passes the notes to onSubmit apart from the summary", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    renderForm(onSubmit);
    fireEvent.change(screen.getByLabelText(COPY.summaryLabel), {
      target: { value: "Flights to Lisbon" },
    });
    fireEvent.change(screen.getByLabelText(COPY.notesLabel), {
      target: { value: "Booking ref QX4T7B" },
    });
    fireEvent.click(screen.getByRole("button", { name: COPY.submitButton }));
    await vi.waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({
          description: "Flights to Lisbon",
          notes: "Booking ref QX4T7B",
        }),
      );
    });
  });
});
