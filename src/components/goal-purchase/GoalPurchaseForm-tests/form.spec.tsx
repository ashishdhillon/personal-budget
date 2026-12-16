import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_FORM_COPY } from "@/components/goal-purchase/copy";
import { GoalPurchaseForm } from "@/components/goal-purchase/GoalPurchaseForm";
import { todayCalendarDay } from "@/lib/calendar-day";
import { currencyFormatter } from "@/lib/formatters";

afterEach(cleanup);

describe("GoalPurchaseForm — fields", () => {
  describe("renders the amount field", () => {
    it("shows the amount label", () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      expect(
        screen.getByText(GOAL_PURCHASE_FORM_COPY.amountLabel),
      ).toBeDefined();
    });
  });

  describe("renders the date field", () => {
    it("shows the date label", () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.getByText(GOAL_PURCHASE_FORM_COPY.dateLabel)).toBeDefined();
    });
  });

  describe("renders the expense note", () => {
    it("shows the ledger name in the expense note", () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Travel Fund"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      expect(
        screen.getByText(GOAL_PURCHASE_FORM_COPY.expenseNote("Travel Fund")),
      ).toBeDefined();
    });

    it("shows the formatted default amount in the expense note", () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Travel Fund"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      expect(screen.getByText(currencyFormatter.format(5000))).toBeDefined();
    });

    it("updates the expense note preview when the user edits the amount", () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Travel Fund"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      fireEvent.change(
        screen.getByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel),
        { target: { value: "1250.50" } },
      );
      expect(screen.getByText(currencyFormatter.format(1250.5))).toBeDefined();
    });
  });
});

describe("GoalPurchaseForm — actions", () => {
  describe("Cancel button links to /goals", () => {
    it("renders a Cancel link pointing to /goals", () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      const cancelLink = screen.getByRole("link", {
        name: GOAL_PURCHASE_FORM_COPY.cancelButton,
      });
      expect(cancelLink.getAttribute("href")).toBe("/goals");
    });
  });

  describe("submit button calls onSubmit", () => {
    it("calls onSubmit when the submit button is clicked", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(onSubmit).toHaveBeenCalledOnce();
      });
    });

    it("passes the entered amount to onSubmit", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      fireEvent.change(
        screen.getByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel),
        { target: { value: "1250.50" } },
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(onSubmit).toHaveBeenCalledOnce();
      });
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ amount: 1250.5 }),
      );
    });

    it("does not call onSubmit when amount is cleared", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      fireEvent.change(
        screen.getByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel),
        { target: { value: "" } },
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(onSubmit).not.toHaveBeenCalled();
      });
    });

    it("shows an amount error when amount is cleared and submit is clicked", async () => {
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={vi.fn()}
        />,
      );
      fireEvent.change(
        screen.getByLabelText(GOAL_PURCHASE_FORM_COPY.amountLabel),
        { target: { value: "" } },
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(
          screen.getByText(GOAL_PURCHASE_FORM_COPY.amountError),
        ).toBeDefined();
      });
    });

    it("passes the entered description to onSubmit", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      fireEvent.change(
        screen.getByLabelText(GOAL_PURCHASE_FORM_COPY.summaryLabel),
        { target: { value: "Monitor refurb" } },
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(onSubmit).toHaveBeenCalledOnce();
      });
      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ description: "Monitor refurb" }),
      );
    });

    it("passes today's local calendar day as the purchase date to onSubmit", async () => {
      const onSubmit = vi.fn().mockResolvedValue(undefined);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(onSubmit).toHaveBeenCalledOnce();
      });
      const callArg = (vi.mocked(onSubmit).mock.calls[0] ?? [])[0] as {
        date: unknown;
      };
      expect(callArg.date).toBe(todayCalendarDay());
    });

    it("shows an error message when onSubmit rejects", async () => {
      const onSubmit = vi.fn().mockRejectedValue(new Error("network error"));
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: GOAL_PURCHASE_FORM_COPY.submitButton,
        }),
      );
      await vi.waitFor(() => {
        expect(
          screen.getByText(GOAL_PURCHASE_FORM_COPY.submitError),
        ).toBeDefined();
      });
    });

    it("clears a stale submit error when a new submission attempt begins", async () => {
      const onSubmit = vi
        .fn()
        .mockRejectedValueOnce(new Error("first failure"))
        .mockResolvedValue(undefined);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      const button = screen.getByRole("button", {
        name: GOAL_PURCHASE_FORM_COPY.submitButton,
      });
      fireEvent.click(button);
      await vi.waitFor(() => {
        expect(
          screen.getByText(GOAL_PURCHASE_FORM_COPY.submitError),
        ).toBeDefined();
      });
      fireEvent.click(button);
      await vi.waitFor(() => {
        expect(
          screen.queryByText(GOAL_PURCHASE_FORM_COPY.submitError),
        ).toBeNull();
      });
    });

    it("re-enables the submit button after onSubmit resolves", async () => {
      let resolve: () => void = () => undefined;
      const deferred = new Promise<void>((res) => {
        resolve = res;
      });
      const onSubmit = vi.fn().mockReturnValue(deferred);
      render(
        <GoalPurchaseForm
          ledgerCashBalance={10000}
          ledgerName="Primary"
          defaultAmount={5000}
          onSubmit={onSubmit}
        />,
      );
      const button = screen.getByRole("button", {
        name: GOAL_PURCHASE_FORM_COPY.submitButton,
      });
      fireEvent.click(button);
      await vi.waitFor(() => {
        expect((button as HTMLButtonElement).disabled).toBe(true);
      });
      resolve();
      await vi.waitFor(() => {
        expect((button as HTMLButtonElement).disabled).toBe(false);
      });
    });
  });
});
