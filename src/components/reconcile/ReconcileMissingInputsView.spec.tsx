import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconcileMissingInputsView } from "@/components/reconcile/ReconcileMissingInputsView";
import { RECONCILE_MISSING_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileMissingInputsView.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

afterEach(cleanup);

const accounts = [
  { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
  { id: "a2", name: "Savings", tier: ReconciliationAccountTier.Reserve },
];
const holdings = [{ id: "h1", name: "Bonds", targetPercent: 40 }];

describe("ReconcileMissingInputsView", () => {
  it("says a holding couldn't be read", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{ isComplete: true, missingAccountIds: [] }}
        hasUnreadableHolding
        holdings={[]}

        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.unreadableHolding),
    ).toBeDefined();
  });

  it("doesn't ask for holdings when the only one couldn't be read", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{ isComplete: true, missingAccountIds: [] }}
        hasUnreadableHolding
        holdings={[]}
        holdingsNeeded
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.noHoldings),
    ).toBeNull();
  });

  it("says a closed month ended without the missing values", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{ isComplete: false, missingAccountIds: ["a2"] }}
        holdings={holdings}
        isClosed
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.closed.body),
    ).toBeDefined();
  });

  it("doesn't ask a closed month for the missing values", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{ isComplete: false, missingAccountIds: ["a2"] }}
        holdings={holdings}
        isClosed
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.body),
    ).toBeNull();
  });

  it("says a closed month had no cash account", () => {
    render(
      <ReconcileMissingInputsView
        accounts={[]}
        cards={[]}
        completeness={{ isComplete: true, missingAccountIds: [] }}
        holdings={holdings}
        isClosed
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.closed.noAccounts),
    ).toBeDefined();
  });

  it("lists only the accounts whose balance is missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: false,
          missingAccountIds: ["a2"],
        }}
        holdings={holdings}
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByRole("list", {
        name: RECONCILE_MISSING_INPUTS_VIEW_COPY.accountsLabel,
      }).textContent,
    ).toBe("Savings");
  });

  it("omits the account list when no balance is missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
        }}
        holdings={holdings}
        missingCardIds={[]}
        missingHoldingIds={["h1"]}
      />,
    );
    expect(
      screen.queryByRole("list", {
        name: RECONCILE_MISSING_INPUTS_VIEW_COPY.accountsLabel,
      }),
    ).toBeNull();
  });

  it("lists only the cards with a balance missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[
          { id: "rewards", name: "Rewards Card" },
          { id: "store", name: "Store card" },
        ]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
        }}
        holdings={holdings}
        missingCardIds={["store"]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByRole("list", {
        name: RECONCILE_MISSING_INPUTS_VIEW_COPY.cardsLabel,
      }).textContent,
    ).toBe("Store card");
  });

  it("lists the holdings whose balance is missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
        }}
        holdings={holdings}
        missingCardIds={[]}
        missingHoldingIds={["h1"]}
      />,
    );
    expect(
      screen.getByRole("list", {
        name: RECONCILE_MISSING_INPUTS_VIEW_COPY.holdingsLabel,
      }).textContent,
    ).toBe("Bonds");
  });

  it("prompts to add holdings when they are needed", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
        }}
        holdings={[]}
        holdingsNeeded
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.noHoldings),
    ).toBeDefined();
  });

  it("doesn't ask for values when none are missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
        }}
        holdings={[]}
        holdingsNeeded
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.queryByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.body),
    ).toBeNull();
  });

  it("prompts to add a cash account when there are none", () => {
    render(
      <ReconcileMissingInputsView
        accounts={[]}
        cards={[]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
        }}
        holdings={[]}
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.noAccounts),
    ).toBeDefined();
  });
});
