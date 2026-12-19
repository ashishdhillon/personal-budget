import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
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
} from "@/components/ledger-detail/LedgerDetailView-tests/fixtures";
import { LEDGER_TRANSACTION_LIST_COPY } from "@/components/ledger-transactions/copy";

afterEach(cleanup);

describe("LedgerDetailView — content", () => {
  describe("breadcrumb", () => {
    it("renders a link back to /ledgers", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      const link = screen.getByRole("link", {
        name: PAGE_BREADCRUMB_COPY.backLabel(
          LEDGER_DETAIL_COPY.breadcrumbParent,
        ),
      });
      expect(link.getAttribute("href")).toBe("/ledgers");
    });

    it("ends with the ledger's name", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger({ name: "Everyday Spending" })}
        />,
      );
      const nav = screen.getByRole("navigation", {
        name: PAGE_BREADCRUMB_COPY.navLabel,
      });
      expect(nav.textContent).toBe(
        `${PAGE_BREADCRUMB_COPY.dashboard} / ${LEDGER_DETAIL_COPY.breadcrumbParent} / Everyday Spending`,
      );
    });
  });

  describe("header", () => {
    it("renders the ledger name as heading", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger({ name: "Everyday Spending" })}
        />,
      );
      expect(screen.getAllByText("Everyday Spending").length).toBeGreaterThan(
        0,
      );
    });

    it("renders the edit ledger trigger button", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger({ name: "Test Ledger" })}
        />,
      );
      // EditLedgerDialog renders a trigger with aria-label "Edit {name}"
      expect(
        screen.getByRole("button", { name: /edit test ledger/i }),
      ).toBeDefined();
    });

    it("renders the Add Expense button", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(
        screen.getAllByText(LEDGER_DETAIL_COPY.addExpenseButton).length,
      ).toBeGreaterThan(0);
    });

    it("renders the Add Deposit button", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(
        screen.getAllByText(LEDGER_DETAIL_COPY.addDepositButton).length,
      ).toBeGreaterThan(0);
    });
  });

  describe("summary cards", () => {
    it("renders the total balance section title", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(
        screen.getByText(LEDGER_DETAIL_COPY.totalSectionTitle),
      ).toBeDefined();
    });

    it("renders the total balance as cash plus investment", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger({ cashBalance: 300, investmentBalance: 700 })}
        />,
      );
      expect(screen.getByText("$1,000.00")).toBeDefined();
    });

    it("renders the cash/investment split section title", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(
        screen.getByText(LEDGER_DETAIL_COPY.splitSectionTitle),
      ).toBeDefined();
    });

    it("renders the this-month section title", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(
        screen.getByText(LEDGER_DETAIL_COPY.monthSectionTitle),
      ).toBeDefined();
    });
  });

  describe("goals section", () => {
    it("renders the goals section title", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(screen.getByText(LEDGER_GOALS_SUMMARY_COPY.title)).toBeDefined();
    });

    it("renders the Add Goal button", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeLedger()} />);
      expect(
        screen.getByRole("button", {
          name: LEDGER_GOALS_SUMMARY_COPY.addGoalButton,
        }),
      ).toBeDefined();
    });

    it("renders goal names from savingsGoals prop", () => {
      const goals = [
        makeGoal({ id: "g1", name: "Emergency Fund" }),
        makeGoal({ id: "g2", name: "Vacation" }),
      ];
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          savingsGoals={goals}
        />,
      );
      expect(screen.getByText("Emergency Fund")).toBeDefined();
      expect(screen.getByText("Vacation")).toBeDefined();
    });

    it("leaves closed goals out of the list", () => {
      const goals = [
        makeGoal({ id: "g1", name: "Emergency Fund" }),
        makeGoal({ id: "g2", name: "Concert", closedAt: "2026-02-20" }),
      ];
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger()}
          savingsGoals={goals}
        />,
      );
      expect(screen.queryByText("Concert")).toBeNull();
    });

    it("counts only open goals in the header", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          savingsGoals={[
            makeGoal({ id: "g1" }),
            makeGoal({ id: "g2", closedAt: "2026-02-20" }),
          ]}
        />,
      );
      expect(screen.getByText(LEDGER_DETAIL_COPY.headerGoals(1))).toBeDefined();
    });
  });

  describe("cash and investment split", () => {
    it("is hidden without a cash cap or investment balance", () => {
      render(<LedgerDetailView {...baseProps} ledger={makeSimpleLedger()} />);
      expect(
        screen.queryByText(LEDGER_DETAIL_COPY.splitSectionTitle),
      ).toBeNull();
    });

    it("leaves the cash cap out of the header when hidden", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          savingsGoals={[makeGoal()]}
        />,
      );
      expect(screen.getByText(LEDGER_DETAIL_COPY.headerGoals(1))).toBeDefined();
    });

    it("is shown with a negative investment balance and no cash cap", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger({ investmentBalance: -40 })}
        />,
      );
      expect(
        screen.getByText(LEDGER_DETAIL_COPY.splitSectionTitle),
      ).toBeDefined();
    });
  });

  describe("transaction history", () => {
    it("shows the ledger's cash cap changes", () => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeLedger({
            cashCap: 2000,
            priorSettings: { "2026-05-01": { cashCap: 250 } },
          })}
          transactions={[makeTransaction()]}
        />,
      );
      expect(
        screen.getByText(
          LEDGER_TRANSACTION_LIST_COPY.cashCapChanged("$2,000.00"),
        ),
      ).toBeDefined();
    });
  });
});
