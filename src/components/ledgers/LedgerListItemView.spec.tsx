import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { LedgerActivity } from "@/lib/ledgers/activity";
import type { Ledger } from "@/lib/types";

import { LEDGER_LIST_ITEM_COPY, LEDGERS_PAGE_COPY } from "./copy";
import { LedgerListItemView } from "./LedgerListItem";

afterEach(cleanup);

function makeLedger(overrides: Partial<Ledger> = {}): Ledger {
  return {
    id: "test-id",
    name: "Test Ledger",
    cashCap: undefined,
    cashBalance: 100,
    investmentBalance: 50,
    goalsCount: 0,
    ...overrides,
  };
}

function makeActivity(overrides: Partial<LedgerActivity> = {}): LedgerActivity {
  return { date: new Date(2026, 10, 15), amount: 120, ...overrides };
}

function renderRow(ledger: Ledger, { showSplit = false } = {}) {
  render(
    <table>
      <tbody>
        <LedgerListItemView
          ledger={ledger}
          showSplit={showSplit}
          onEdit={vi.fn().mockResolvedValue(undefined)}
          deleteDialogOpen={false}
          onDeleteDialogOpenChange={vi.fn()}
          onDeleteMenuClick={vi.fn()}
          onDeleteConfirm={vi.fn()}
        />
      </tbody>
    </table>,
  );
}

describe("LedgerListItemView", () => {
  describe("name column", () => {
    it("links the name to the ledger's page", () => {
      renderRow(makeLedger({ id: "ledger-7", name: "Vacation" }));
      expect(
        screen.getByRole("link", { name: "Vacation" }).getAttribute("href"),
      ).toBe("/ledgers/ledger-7");
    });
  });

  describe("split cells", () => {
    it("leaves out the investment balance without showSplit", () => {
      renderRow(makeLedger({ cashBalance: 100, investmentBalance: 37 }));
      expect(screen.queryByText("$37.00")).toBeNull();
    });

    it("shows the investment balance with showSplit", () => {
      renderRow(makeLedger({ cashBalance: 100, investmentBalance: 37 }), {
        showSplit: true,
      });
      expect(screen.getByText("$37.00")).toBeDefined();
    });

    it("leaves out the cap usage without showSplit", () => {
      renderRow(makeLedger({ cashCap: undefined }));
      expect(screen.queryByText(LEDGERS_PAGE_COPY.noCashCapLabel)).toBeNull();
    });
  });

  describe("cap usage column", () => {
    it("renders 'no cash cap' text when cashCap is undefined", () => {
      const ledger = makeLedger({ cashCap: undefined });
      renderRow(ledger, { showSplit: true });
      expect(screen.getByText(LEDGERS_PAGE_COPY.noCashCapLabel)).toBeDefined();
    });

    it("does not render 'no cash cap' text when cashCap is set", () => {
      const ledger = makeLedger({ cashCap: 1000 });
      renderRow(ledger, { showSplit: true });
      expect(screen.queryByText(LEDGERS_PAGE_COPY.noCashCapLabel)).toBeNull();
    });

    it("renders the cap usage progressbar with a descriptive accessible name", () => {
      const ledger = makeLedger({
        name: "Everyday Spending",
        cashCap: 1000,
        cashBalance: 750,
      });
      renderRow(ledger, { showSplit: true });
      const bar = screen.getByRole("progressbar", {
        name: LEDGERS_PAGE_COPY.capUsageBarLabel("Everyday Spending"),
      });
      expect(bar).toBeDefined();
    });
  });

  describe("goals column", () => {
    it("renders em dash when goalsCount is 0", () => {
      const ledger = makeLedger({ goalsCount: 0 });
      renderRow(ledger);
      const goalsCell = screen.getByTestId("goals-cell");
      expect(
        within(goalsCell).getByText(LEDGER_LIST_ITEM_COPY.goalsNone),
      ).toBeDefined();
    });

    it("renders the goals count when goalsCount is non-zero", () => {
      const ledger = makeLedger({ goalsCount: 3 });
      renderRow(ledger);
      expect(screen.getByText("3")).toBeDefined();
    });
  });

  describe("activity column", () => {
    it("renders the activityNone placeholder when there is no activity", () => {
      renderRow(makeLedger());
      const activityCell = screen.getByRole("cell", {
        name: LEDGER_LIST_ITEM_COPY.activityNoneAriaLabel,
      });
      expect(
        within(activityCell).getByText(LEDGER_LIST_ITEM_COPY.activityNone),
      ).toBeDefined();
    });

    it("renders the latest activity's signed amount", () => {
      renderRow(
        makeLedger({
          lastActivity: makeActivity({ amount: -19.5 }),
        }),
      );
      expect(screen.getByText("-$19.50")).toBeDefined();
    });

    it("renders the latest activity's date", () => {
      renderRow(
        makeLedger({
          lastActivity: makeActivity({ date: new Date(2026, 11, 3) }),
        }),
      );
      expect(screen.getByText("Dec 3, 2026")).toBeDefined();
    });
  });
});
