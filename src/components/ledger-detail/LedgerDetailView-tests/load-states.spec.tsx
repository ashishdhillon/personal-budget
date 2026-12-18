import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import {
  LEDGER_DETAIL_COPY,
  LEDGER_GOALS_SUMMARY_COPY,
} from "@/components/ledger-detail/copy";
import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import {
  baseProps,
  makeGoal,
  makeLedger,
  makeSimpleLedger,
  makeTransaction,
  nextSteps,
  noGoals,
  noTransactions,
} from "@/components/ledger-detail/LedgerDetailView-tests/fixtures";

afterEach(cleanup);

describe("LedgerDetailView — next steps and load states", () => {
  describe("next steps", () => {
    it("are shown for an empty ledger", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeSimpleLedger()} />);
      expect(nextSteps()).not.toBeNull();
    });

    it("leave focus on the heading, which outlives them", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeSimpleLedger()} />);
      fireEvent.click(
        screen.getByRole("button", {
          name: LEDGER_DETAIL_COPY.nextStepsDepositButton,
        }),
      );
      expect(document.activeElement).toBe(
        screen.getByRole("heading", { level: 1, name: "Test Ledger" }),
      );
    });

    it("are not shown once the ledger has a goal", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          savingsGoals={[makeGoal()]}
        />,
      );
      expect(nextSteps()).toBeNull();
    });

    it("are not shown once the ledger has a transaction", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          transactions={[makeTransaction()]}
        />,
      );
      expect(nextSteps()).toBeNull();
    });

    it("are not shown for an empty ledger with a cash cap", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger({ cashCap: 500 })}
        />,
      );
      expect(nextSteps()).toBeNull();
    });

    it("leave an empty ledger with a cash cap its usual empty list", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger({ cashCap: 500 })}
        />,
      );
      expect(noTransactions()).not.toBeNull();
    });

    it.each(["ledgerState", "transactionsState", "goalsState"])(
      "are not shown while %s is loading",
      (state) => {
        render(
          <LedgerDetailView
            {...baseProps}
            ledger={makeSimpleLedger()}
            {...{ [state]: "loading" }}
          />,
        );
        expect(nextSteps()).toBeNull();
      },
    );

    it.each(["ledgerState", "transactionsState", "goalsState"])(
      "are not shown when %s is an error",
      (state) => {
        render(
          <LedgerDetailView
            {...baseProps}
            ledger={makeSimpleLedger()}
            {...{ [state]: "error" }}
          />,
        );
        expect(nextSteps()).toBeNull();
      },
    );
  });

  describe("loading", () => {
    it("shows no figures before the ledger is known", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={undefined}
          ledgerState="loading"
        />,
      );
      expect(screen.queryByText(/\$0\.00/)).toBeNull();
    });

    it("shows no goal count before the ledger is known", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={undefined}
          ledgerState="loading"
        />,
      );
      expect(
        screen.queryByText(LEDGER_DETAIL_COPY.headerGoals(0), { exact: false }),
      ).toBeNull();
    });

    it("does not say there are no goals while they load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          goalsState="loading"
        />,
      );
      expect(noGoals()).toBeNull();
    });

    it("does not say an empty ledger has no transactions while goals load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          goalsState="loading"
        />,
      );
      expect(noTransactions()).toBeNull();
    });

    it("does not say an empty ledger has no goals while transactions load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          transactionsState="loading"
        />,
      );
      expect(noGoals()).toBeNull();
    });

    it("shows loaded transactions while goals load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          transactions={[makeTransaction()]}
          goalsState="loading"
        />,
      );
      expect(screen.getByText("Paycheck")).toBeDefined();
    });
  });

  describe("load error", () => {
    it("is announced", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={undefined}
          ledgerState="error"
        />,
      );
      expect(screen.getByRole("alert").textContent).toBe(
        LEDGER_DETAIL_COPY.loadError,
      );
    });

    it("shows no balance when transactions failed to load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          transactionsState="error"
        />,
      );
      expect(
        screen.queryByText(LEDGER_DETAIL_COPY.totalSectionTitle),
      ).toBeNull();
    });

    it("does not say there are no transactions when they failed to load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          transactionsState="error"
        />,
      );
      expect(noTransactions()).toBeNull();
    });

    it("does not say there are no goals when they failed to load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          goalsState="error"
        />,
      );
      expect(noGoals()).toBeNull();
    });

    it("leaves out the goal count when goals failed to load", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          goalsState="error"
        />,
      );
      expect(
        screen.queryByText(LEDGER_DETAIL_COPY.headerGoals(0), { exact: false }),
      ).toBeNull();
    });

    it("keeps the goals section usable when only transactions failed", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          transactionsState="error"
        />,
      );
      expect(
        screen.getByRole("button", {
          name: LEDGER_GOALS_SUMMARY_COPY.addGoalButton,
        }),
      ).toBeDefined();
    });
  });
});
