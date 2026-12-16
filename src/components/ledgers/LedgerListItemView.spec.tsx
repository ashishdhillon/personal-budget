import {
  cleanup,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  LEDGER_LIST_ITEM_COPY,
  LEDGERS_PAGE_COPY,
  OVERSPENT_LABEL_COPY,
} from "@/components/ledgers/copy";
import { LedgerListItemView } from "@/components/ledgers/LedgerListItem";
import type { LedgerActivity } from "@/lib/ledgers/activity";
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

function makeActivity(overrides: Partial<LedgerActivity> = {}): LedgerActivity {
  return { date: "2026-11-15", amount: 120, ...overrides };
}

function renderRow(
  ledger: Ledger,
  { deleteDialogOpen = false, showSplit = false } = {},
) {
  render(
    <table>
      <tbody>
        <LedgerListItemView
          ledger={ledger}
          showSplit={showSplit}
          onEdit={vi.fn().mockResolvedValue(undefined)}
          deleteDialogOpen={deleteDialogOpen}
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

    it("has one link per row, so the row's actions are not inside it", () => {
      renderRow(makeLedger());
      expect(screen.getAllByRole("link")).toHaveLength(1);
    });

    it("opens the ledger when a cell outside the name is clicked", () => {
      renderRow(makeLedger());
      const onLinkClick = vi.fn((event: Event) => {
        event.preventDefault();
      });
      screen.getByRole("link").addEventListener("click", onLinkClick);
      fireEvent.click(screen.getByText("$150.00"));
      expect(onLinkClick).toHaveBeenCalledOnce();
    });

    it("passes a Cmd-click on a cell through to the link", () => {
      renderRow(makeLedger());
      const onLinkClick = vi.fn((event: MouseEvent) => {
        event.preventDefault();
      });
      screen.getByRole("link").addEventListener("click", onLinkClick);
      fireEvent.click(screen.getByText("$150.00"), { metaKey: true });
      expect(onLinkClick.mock.calls[0]?.[0].metaKey).toBe(true);
    });

    it("does not open the ledger from a click inside the delete dialog", () => {
      renderRow(makeLedger(), { deleteDialogOpen: true });
      const onLinkClick = vi.fn((event: Event) => {
        event.preventDefault();
      });
      screen
        .getByRole("link", { hidden: true })
        .addEventListener("click", onLinkClick);
      fireEvent.click(
        screen.getByText(LEDGER_LIST_ITEM_COPY.deleteConfirmTitle),
      );
      expect(onLinkClick).not.toHaveBeenCalled();
    });

    it("opens the ledger in a new tab on a middle click", () => {
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      renderRow(makeLedger({ id: "ledger-7" }));
      fireEvent(
        screen.getByText("$150.00"),
        new MouseEvent("auxclick", { bubbles: true, button: 1 }),
      );
      expect(open).toHaveBeenCalledWith(
        expect.stringContaining("/ledgers/ledger-7"),
        "_blank",
        "noopener",
      );
      open.mockRestore();
    });

    it("leaves a middle click on the name link to the browser", () => {
      const open = vi.spyOn(window, "open").mockReturnValue(null);
      renderRow(makeLedger());
      fireEvent(
        screen.getByRole("link"),
        new MouseEvent("auxclick", { bubbles: true, button: 1 }),
      );
      expect(open).not.toHaveBeenCalled();
      open.mockRestore();
    });

    it("does not open the ledger from a click that ends a text selection", () => {
      const getSelection = vi
        .spyOn(window, "getSelection")
        .mockReturnValue({ toString: () => "$150.00" } as Selection);
      renderRow(makeLedger());
      const onLinkClick = vi.fn((event: Event) => {
        event.preventDefault();
      });
      screen.getByRole("link").addEventListener("click", onLinkClick);
      fireEvent.click(screen.getByText("$150.00"));
      expect(onLinkClick).not.toHaveBeenCalled();
      getSelection.mockRestore();
    });

    it("does not open the ledger when a row action is clicked", () => {
      renderRow(makeLedger());
      const onLinkClick = vi.fn((event: Event) => {
        event.preventDefault();
      });
      screen.getByRole("link").addEventListener("click", onLinkClick);
      fireEvent.click(
        screen.getByRole("button", {
          name: LEDGER_LIST_ITEM_COPY.overflowMenuLabel,
        }),
      );
      expect(onLinkClick).not.toHaveBeenCalled();
    });

    it("keeps the row's actions outside the link", () => {
      renderRow(makeLedger());
      const link = screen.getByRole("link");
      const menu = screen.getByRole("button", {
        name: LEDGER_LIST_ITEM_COPY.overflowMenuLabel,
      });
      expect(link.contains(menu)).toBe(false);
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
          lastActivity: makeActivity({ date: "2026-12-03" }),
        }),
      );
      expect(screen.getByText("Dec 3, 2026")).toBeDefined();
    });

    it("renders the latest activity's date in a timezone behind UTC", () => {
      const originalTZ = process.env["TZ"];
      process.env["TZ"] = "America/Los_Angeles";
      try {
        renderRow(
          makeLedger({
            lastActivity: makeActivity({ date: "2026-12-03" }),
          }),
        );
        expect(screen.getByText("Dec 3, 2026")).toBeDefined();
      } finally {
        if (originalTZ === undefined) delete process.env["TZ"];
        else process.env["TZ"] = originalTZ;
      }
    });
  });

  describe("overspent ledger", () => {
    it("labels an overspent ledger in words", () => {
      renderRow(makeLedger({ cashBalance: -42.5, investmentBalance: 0 }));
      expect(screen.getByText(OVERSPENT_LABEL_COPY.label)).toBeDefined();
    });

    it("shows the negative cash balance with its sign", () => {
      renderRow(makeLedger({ cashBalance: -42.5, investmentBalance: 0 }));
      const cashCell = within(screen.getByRole("row")).getAllByRole("cell")[1];
      expect(cashCell?.textContent).toBe("-$42.50");
    });

    it("does not label a ledger that is not overspent", () => {
      renderRow(makeLedger({ cashBalance: 0 }));
      expect(screen.queryByText(OVERSPENT_LABEL_COPY.label)).toBeNull();
    });
  });
});
