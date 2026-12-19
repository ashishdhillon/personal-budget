import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import { LEDGERS_PAGE_COPY } from "@/components/ledgers/copy";
import { LedgerList } from "@/components/ledgers/LedgerList";
import type { Ledger } from "@/lib/types";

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

describe("LedgerList", () => {
  const onNewLedger = vi.fn();
  const onEditLedger = vi.fn().mockResolvedValue(undefined);
  const onDeleteLedger = vi.fn();

  it("has a breadcrumb back to the dashboard", () => {
    render(
      <LedgerList
        ledgers={[]}
        isLoading={false}
        onNewLedger={onNewLedger}
        onEditLedger={onEditLedger}
        onDeleteLedger={onDeleteLedger}
      />,
    );
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(`${PAGE_BREADCRUMB_COPY.dashboard} / ${LEDGERS_PAGE_COPY.title}`);
  });

  describe("empty state", () => {
    it("renders the empty state message when there are no ledgers", () => {
      render(
        <LedgerList
          ledgers={[]}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(
        screen.getByText(LEDGERS_PAGE_COPY.emptyStateMessage),
      ).toBeDefined();
    });
  });

  describe("empty state guidance", () => {
    it("explains what a ledger is", () => {
      render(
        <LedgerList
          ledgers={[]}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(
        screen.getByText(LEDGERS_PAGE_COPY.emptyStateDescription),
      ).toBeDefined();
    });

    it("calls onNewLedger from the create button", () => {
      const onNewLedger = vi.fn();
      render(
        <LedgerList
          ledgers={[]}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      fireEvent.click(
        screen.getByRole("button", {
          name: LEDGERS_PAGE_COPY.emptyStateCreateButton,
        }),
      );
      expect(onNewLedger).toHaveBeenCalledOnce();
    });
  });

  describe("error state", () => {
    it("renders the load error", () => {
      render(
        <LedgerList
          ledgers={[]}
          hasError={true}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(screen.getByRole("alert").textContent).toBe(
        LEDGERS_PAGE_COPY.loadError,
      );
    });

    it("does not render the empty state message", () => {
      render(
        <LedgerList
          ledgers={[]}
          hasError={true}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(
        screen.queryByText(LEDGERS_PAGE_COPY.emptyStateMessage),
      ).toBeNull();
    });
  });

  describe("investment and cap usage columns", () => {
    const simple = makeLedger({ id: "simple", investmentBalance: 0 });

    function renderedHeaders(ledgers: Ledger[]) {
      render(
        <LedgerList
          ledgers={ledgers}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      return screen
        .getAllByRole("columnheader")
        .map((header) => header.textContent);
    }

    it("are hidden while no ledger has a cash cap or investment balance", () => {
      expect(renderedHeaders([simple])).toEqual([
        LEDGERS_PAGE_COPY.columnLedger,
        LEDGERS_PAGE_COPY.columnCash,
        LEDGERS_PAGE_COPY.columnTotal,
        LEDGERS_PAGE_COPY.columnGoals,
        LEDGERS_PAGE_COPY.columnActivity,
        "",
      ]);
    });

    it("are shown when one of the ledgers has a cash cap", () => {
      const capped = makeLedger({
        id: "capped",
        cashCap: 500,
        investmentBalance: 0,
      });
      expect(renderedHeaders([simple, capped])).toEqual([
        LEDGERS_PAGE_COPY.columnLedger,
        LEDGERS_PAGE_COPY.columnCash,
        LEDGERS_PAGE_COPY.columnInvestment,
        LEDGERS_PAGE_COPY.columnCapUsage,
        LEDGERS_PAGE_COPY.columnTotal,
        LEDGERS_PAGE_COPY.columnGoals,
        LEDGERS_PAGE_COPY.columnActivity,
        "",
      ]);
    });

    it("are matched by as many cells in each row", () => {
      const headers = renderedHeaders([simple]);
      expect(screen.getAllByRole("cell")).toHaveLength(headers.length);
    });
  });

  describe("loading state", () => {
    it("does not render the empty state message while loading", () => {
      render(
        <LedgerList
          ledgers={[]}
          isLoading={true}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(
        screen.queryByText(LEDGERS_PAGE_COPY.emptyStateMessage),
      ).toBeNull();
    });
  });

  describe("activity", () => {
    it("shows each ledger's own last activity", () => {
      const ledgers = [
        makeLedger({ id: "1", name: "Everyday Spending" }),
        makeLedger({
          id: "2",
          name: "Emergency Fund",
          lastActivity: { date: "2026-12-03", amount: 250 },
        }),
      ];
      render(
        <LedgerList
          ledgers={ledgers}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      const rowText = (name: string) =>
        screen.getAllByRole("row").find((row) => row.textContent.includes(name))
          ?.textContent;
      expect([
        rowText("Everyday Spending")?.includes("+$250.00"),
        rowText("Emergency Fund")?.includes("+$250.00"),
      ]).toEqual([false, true]);
    });
  });

  describe("populated state", () => {
    it("links the mobile entry to the ledger's page", () => {
      render(
        <LedgerList
          ledgers={[makeLedger({ id: "ledger-7", name: "Vacation" })]}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      const link = screen
        .getAllByRole("link", { name: "Vacation" })
        .find((candidate) => candidate.closest("li") !== null);
      expect(link?.getAttribute("href")).toBe("/ledgers/ledger-7");
    });

    it("renders each ledger name", () => {
      const ledgers = [
        makeLedger({ id: "1", name: "Everyday Spending" }),
        makeLedger({ id: "2", name: "Emergency Fund" }),
      ];
      render(
        <LedgerList
          ledgers={ledgers}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(screen.getAllByText("Everyday Spending").length).toBeGreaterThan(
        0,
      );
      expect(screen.getAllByText("Emergency Fund").length).toBeGreaterThan(0);
    });

    it("does not render the empty state message when ledgers exist", () => {
      const ledgers = [makeLedger({ id: "1" })];
      render(
        <LedgerList
          ledgers={ledgers}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(
        screen.queryByText(LEDGERS_PAGE_COPY.emptyStateMessage),
      ).toBeNull();
    });
  });

  describe("header summary sub line", () => {
    it("shows the correct ledger count in the summary", () => {
      const ledgers = [makeLedger({ id: "1" }), makeLedger({ id: "2" })];
      render(
        <LedgerList
          ledgers={ledgers}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(screen.getByText(/2 active ·/)).toBeDefined();
    });

    it("uses 'active' when there is exactly one ledger", () => {
      render(
        <LedgerList
          ledgers={[makeLedger({ id: "1" })]}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(screen.getByText(/1 active ·/)).toBeDefined();
    });

    it("shows the combined cash and investment total in the summary", () => {
      const ledgers = [
        makeLedger({ id: "1", cashBalance: 1000, investmentBalance: 200 }),
        makeLedger({ id: "2", cashBalance: 500, investmentBalance: 300 }),
      ];
      render(
        <LedgerList
          ledgers={ledgers}
          isLoading={false}
          onNewLedger={onNewLedger}
          onEditLedger={onEditLedger}
          onDeleteLedger={onDeleteLedger}
        />,
      );
      expect(screen.getByText(/\$2,000\.00 total/)).toBeDefined();
    });
  });
});
