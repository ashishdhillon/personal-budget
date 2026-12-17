import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { LEDGER_TRANSACTION_LIST_COPY as COPY } from "@/components/ledger-transactions/copy";
import { DeleteTransactionDialog } from "@/components/ledger-transactions/DeleteTransactionDialog";
import type { SavingsGoalKind } from "@/lib/firebase/schema/savings-goals";

afterEach(cleanup);

function renderFor(kind: SavingsGoalKind, onConfirm = vi.fn()) {
  render(
    <DeleteTransactionDialog
      goalName="Concert"
      closedGoalKind={kind}
      open
      onConfirm={onConfirm}
      onOpenChange={vi.fn()}
    />,
  );
  return onConfirm;
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

describe("DeleteTransactionDialog — a completed single-purchase goal", () => {
  it("says the expense completed the goal", () => {
    renderFor("single");
    expect(
      screen.getByText(
        COPY.deleteClosedSingleGoalPurchaseDescription("Concert"),
      ),
    ).toBeDefined();
  });

  it("reopens the goal", () => {
    const onConfirm = renderFor("single");
    click(COPY.deleteReopenGoalButton);
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("reopen");
  });

  it("deletes the goal", () => {
    const onConfirm = renderFor("single");
    click(COPY.deleteGoalButton);
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("delete-goal");
  });

  it("offers no plain delete", () => {
    renderFor("single");
    expect(
      screen.queryByRole("button", { name: COPY.deleteConfirmButton }),
    ).toBeNull();
  });
});

describe("DeleteTransactionDialog — a completed multi-purchase goal", () => {
  it("says the expense is one of the goal's purchases", () => {
    renderFor("multi");
    expect(
      screen.getByText(
        COPY.deleteClosedMultiGoalPurchaseDescription("Concert"),
      ),
    ).toBeDefined();
  });

  it("keeps the goal completed", () => {
    const onConfirm = renderFor("multi");
    click(COPY.deleteKeepGoalClosedButton);
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("keep-closed");
  });

  it("reopens the goal", () => {
    const onConfirm = renderFor("multi");
    click(COPY.deleteReopenGoalButton);
    expect(onConfirm).toHaveBeenCalledExactlyOnceWith("reopen");
  });

  it("offers no goal delete", () => {
    renderFor("multi");
    expect(
      screen.queryByRole("button", { name: COPY.deleteGoalButton }),
    ).toBeNull();
  });
});
