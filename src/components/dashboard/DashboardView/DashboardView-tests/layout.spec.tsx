import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ACCOUNTS_PAGE_COPY } from "@/components/accounts/copy";
import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import { DASHBOARD_CARD_COPY } from "@/components/dashboard/DashboardCard/DashboardCard.copy";
import {
  DashboardView,
  type DashboardViewProps,
} from "@/components/dashboard/DashboardView";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import {
  makeDashboardProps,
  makeEmptyDashboardProps,
} from "@/components/dashboard/DashboardView/fixtures";
import { MISSING_INPUTS_CARD_COPY } from "@/components/investments/copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

afterEach(cleanup);

function renderView(overrides: Partial<DashboardViewProps> = {}) {
  render(<DashboardView {...makeDashboardProps(overrides)} />);
}

describe("DashboardView", () => {
  it("links each area to its page, money first and setup last", () => {
    renderView();
    expect(
      screen.getAllByRole("link").map((link) => link.getAttribute("href")),
    ).toEqual([
      "/ledgers",
      "/goals",
      "/reconcile",
      "/investments",
      "/accounts",
      "/expenses",
      "/annuities",
    ]);
  });

  it("keeps the other areas' figures when one fails to load", () => {
    renderView({ goals: { goals: [], status: "error" } });
    expect(screen.getAllByRole("alert")).toHaveLength(1);
    expect(screen.getByText(COPY.expenseCount(4))).toBeDefined();
  });

  it("says what each area is missing for a new user", () => {
    render(<DashboardView {...makeEmptyDashboardProps()} />);
    for (const text of [
      COPY.noOpenGoals,
      COPY.noAccounts,
      COPY.noExpenses,
      COPY.noAnnuities,
      MISSING_INPUTS_CARD_COPY.cashAccounts.title,
    ]) {
      expect(screen.getByText(text)).toBeDefined();
    }
  });

  it("says there are no ledgers where they are needed", () => {
    render(<DashboardView {...makeEmptyDashboardProps()} />);
    expect(screen.getAllByText(COPY.noLedgers)).toHaveLength(2);
  });

  it("notes the reconcile and investments figures that may be out of date", () => {
    const { investments, reconcile } = makeDashboardProps();
    renderView({
      investments: { ...investments, isOutOfDate: true },
      reconcile: { ...reconcile, isOutOfDate: true },
    });
    expect(screen.getAllByText(DASHBOARD_CARD_COPY.outOfDate)).toHaveLength(2);
  });
});

describe("DashboardView setup areas", () => {
  it("counts the accounts of each type", () => {
    renderView();
    expect(
      screen.getByText(
        ACCOUNTS_PAGE_COPY.accountsSublabel([
          { count: 1, tier: ReconciliationAccountTier.ShortTerm },
          { count: 1, tier: ReconciliationAccountTier.Reserve },
        ]),
      ),
    ).toBeDefined();
  });

  it("totals the annuities by month", () => {
    renderView();
    expect(screen.getByText(COPY.annuitiesMonthly("$435.50"))).toBeDefined();
  });

  it("leaves a finished annuity out of the annuities figures", () => {
    const startDate = new Date(2001, 0, 1);
    renderView({
      annuities: {
        annuities: [
          { durationMonths: 12, monthlyAmount: 420, startDate },
          { durationMonths: undefined, monthlyAmount: 15.5, startDate },
        ],
        status: "ready",
      },
    });
    expect(
      screen.getByText(COPY.annuitiesMonthly("$15.50")).parentElement
        ?.textContent,
    ).toContain(COPY.annuitiesActive(1));
  });

  it("names its areas as the navigation does", () => {
    renderView();
    expect(
      screen.getByRole("link", { name: APP_SHELL_COPY.linkExpenses }),
    ).toBeDefined();
  });
});
