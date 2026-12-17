import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileClosedInputsView } from "@/components/reconcile/ReconcileClosedInputsView";
import { RECONCILE_CLOSED_INPUTS_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileClosedInputsView.copy";
import type { ClosedMonth } from "@/lib/firebase/schema/closed-months";
import { makeClosedMonth } from "@/lib/reconciliation/fixtures";

afterEach(cleanup);

function listText(closed: ClosedMonth, name: string) {
  render(<ReconcileClosedInputsView closed={closed} />);
  return screen.getByRole("list", { name }).textContent;
}

describe("ReconcileClosedInputsView", () => {
  it("shows each account's balance", () => {
    expect(listText(makeClosedMonth(), COPY.accountsHeading)).toBe(
      "Checking$5,000.00",
    );
  });

  it("shows an account not entered as such", () => {
    expect(
      listText(
        makeClosedMonth({ accounts: [{ id: "a2", name: "Savings" }] }),
        COPY.accountsHeading,
      ),
    ).toBe(`Savings${COPY.notEntered}`);
  });

  it("marks an estimated bill", () => {
    render(<ReconcileClosedInputsView closed={makeClosedMonth()} />);
    expect(screen.getByText("Electric").closest("li")?.textContent).toContain(
      COPY.estimatedMarker,
    );
  });

  it("shows both of a card's balances", () => {
    expect(listText(makeClosedMonth(), COPY.cardsHeading)).toBe(
      `Rewards Card${COPY.statementBalanceLabel} $480.00${COPY.totalBalanceLabel} $730.00`,
    );
  });

  it("marks a blank total the month counted as the statement", () => {
    expect(
      listText(
        makeClosedMonth({
          cards: [{ id: "c1", name: "Rewards Card", statementBalance: 480 }],
        }),
        COPY.cardsHeading,
      ),
    ).toContain(COPY.estimatedMarker);
  });

  it("does not mark an entered total", () => {
    expect(listText(makeClosedMonth(), COPY.cardsHeading)).not.toContain(
      COPY.estimatedMarker,
    );
  });

  it("shows the counted total of a blank one", () => {
    expect(
      listText(
        makeClosedMonth({
          cards: [{ id: "c1", name: "Rewards Card", statementBalance: 480 }],
        }),
        COPY.cardsHeading,
      ),
    ).toContain(`${COPY.totalBalanceLabel} $480.00`);
  });

  it("leaves a blank total unentered when the month listed it missing", () => {
    const closed = makeClosedMonth({
      cards: [{ id: "c1", name: "Rewards Card", statementBalance: 480 }],
    });
    closed.outcome.missingCardIds = ["c1"];
    expect(listText(closed, COPY.cardsHeading)).toContain(
      `${COPY.totalBalanceLabel} ${COPY.notEntered}`,
    );
  });

  it("shows what was already invested", () => {
    expect(listText(makeClosedMonth(), COPY.holdingsHeading)).toContain(
      `${COPY.alreadyInvestedLabel}$130.00`,
    );
  });

  it("leaves out the bills when the month counted none", () => {
    render(
      <ReconcileClosedInputsView closed={makeClosedMonth({ expenses: [] })} />,
    );
    expect(
      screen.queryByRole("list", { name: COPY.expensesHeading }),
    ).toBeNull();
  });
});
