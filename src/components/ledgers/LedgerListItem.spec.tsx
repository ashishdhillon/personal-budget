import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LEDGER_LIST_ITEM_COPY } from "@/components/ledgers/copy";
import { LedgerListItem } from "@/components/ledgers/LedgerListItem";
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

describe("LedgerListItem", () => {
  const onDelete = vi.fn();
  const onEdit = vi.fn().mockResolvedValue(undefined);

  it("renders the ledger name", () => {
    const ledger = makeLedger({ name: "Everyday Spending" });
    render(
      <table>
        <tbody>
          <LedgerListItem ledger={ledger} onEdit={onEdit} onDelete={onDelete} />
        </tbody>
      </table>,
    );
    expect(screen.getByText("Everyday Spending")).toBeDefined();
  });

  it("renders the overflow menu button", () => {
    const ledger = makeLedger();
    render(
      <table>
        <tbody>
          <LedgerListItem ledger={ledger} onEdit={onEdit} onDelete={onDelete} />
        </tbody>
      </table>,
    );
    expect(
      screen.getByRole("button", {
        name: LEDGER_LIST_ITEM_COPY.overflowMenuLabel,
      }),
    ).toBeDefined();
  });

  describe("delete flow", () => {
    it("shows the confirmation dialog when Delete is selected from the overflow menu", async () => {
      const ledger = makeLedger({ name: "Test Ledger" });
      render(
        <table>
          <tbody>
            <LedgerListItem
              ledger={ledger}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </tbody>
        </table>,
      );

      fireEvent.click(
        screen.getByRole("button", {
          name: LEDGER_LIST_ITEM_COPY.overflowMenuLabel,
        }),
      );

      const deleteMenuItem = await screen.findByText(
        LEDGER_LIST_ITEM_COPY.deleteMenuLabel,
      );
      fireEvent.click(deleteMenuItem);

      expect(
        screen.getByText(LEDGER_LIST_ITEM_COPY.deleteConfirmTitle),
      ).toBeDefined();
    });

    it("calls onDelete with the ledger id when the confirm button is clicked", async () => {
      const onDelete = vi.fn();
      const ledger = makeLedger({ id: "ledger-xyz" });
      render(
        <table>
          <tbody>
            <LedgerListItem
              ledger={ledger}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </tbody>
        </table>,
      );

      fireEvent.click(
        screen.getByRole("button", {
          name: LEDGER_LIST_ITEM_COPY.overflowMenuLabel,
        }),
      );

      const deleteMenuItem = await screen.findByText(
        LEDGER_LIST_ITEM_COPY.deleteMenuLabel,
      );
      fireEvent.click(deleteMenuItem);
      // Query by role: the overflow menu's "Delete" entry is a `menuitem` and
      // may still be mounted while the confirmation dialog is open, so a
      // text-only query is ambiguous.
      fireEvent.click(
        await screen.findByRole("button", {
          name: LEDGER_LIST_ITEM_COPY.deleteConfirmButton,
        }),
      );

      expect(onDelete).toHaveBeenCalledWith("ledger-xyz");
    });

    it("does not call onDelete when Cancel is clicked", async () => {
      const onDelete = vi.fn();
      const ledger = makeLedger();
      render(
        <table>
          <tbody>
            <LedgerListItem
              ledger={ledger}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          </tbody>
        </table>,
      );

      fireEvent.click(
        screen.getByRole("button", {
          name: LEDGER_LIST_ITEM_COPY.overflowMenuLabel,
        }),
      );

      const deleteMenuItem = await screen.findByText(
        LEDGER_LIST_ITEM_COPY.deleteMenuLabel,
      );
      fireEvent.click(deleteMenuItem);
      fireEvent.click(
        screen.getByText(LEDGER_LIST_ITEM_COPY.deleteCancelButton),
      );

      expect(onDelete).not.toHaveBeenCalled();
    });
  });
});
