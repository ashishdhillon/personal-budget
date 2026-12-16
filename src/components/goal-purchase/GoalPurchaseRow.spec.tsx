import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { GOAL_PURCHASE_ROW_COPY as COPY } from "@/components/goal-purchase/copy";
import {
  GoalPurchaseRow,
  type PurchaseEntry,
} from "@/components/goal-purchase/GoalPurchaseRow";
import type { SavingsGoalPurchase } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

const PURCHASE: SavingsGoalPurchase = {
  id: "p1",
  amount: 400,
  date: "2026-03-09",
  transactionId: "tx-1",
};
const ENTRY: PurchaseEntry = { description: "Airfare", notes: "Seat 14A" };

function renderRow(entry: PurchaseEntry | undefined) {
  const onEdit = vi.fn();
  const onDelete = vi.fn();
  render(
    <ul>
      <GoalPurchaseRow
        purchase={PURCHASE}
        entry={entry}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </ul>,
  );
  return { onEdit, onDelete };
}

describe("GoalPurchaseRow", () => {
  it("edits the purchase with its ledger entry", () => {
    const { onEdit } = renderRow(ENTRY);
    fireEvent.click(
      screen.getByRole("button", { name: COPY.editButtonLabel("Airfare") }),
    );
    expect(onEdit).toHaveBeenCalledWith(PURCHASE, ENTRY);
  });

  it("deletes the purchase with its ledger entry", () => {
    const { onDelete } = renderRow(ENTRY);
    fireEvent.click(
      screen.getByRole("button", { name: COPY.deleteButtonLabel("Airfare") }),
    );
    expect(onDelete).toHaveBeenCalledWith(PURCHASE, ENTRY);
  });

  it("offers no actions when the purchase's expense wasn't found", () => {
    renderRow(undefined);
    expect(screen.queryAllByRole("button")).toHaveLength(0);
  });
});
