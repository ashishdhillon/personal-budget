import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

import { ReconcileMissingInputsView } from "./ReconcileMissingInputsView";
import { RECONCILE_MISSING_INPUTS_VIEW_COPY } from "./ReconcileMissingInputsView.copy";

afterEach(cleanup);

const accounts = [
  { id: "a1", name: "Checking", tier: ReconciliationAccountTier.ShortTerm },
  { id: "a2", name: "Savings", tier: ReconciliationAccountTier.Reserve },
];
const expenses = [
  {
    id: "e1",
    name: "Rent",
    type: ReconciliationExpenseType.StatementBalance,
    typicalAmount: 1500,
  },
];

const holdings = [
  { currentPercent: 50, id: "h1", name: "Bonds", targetPercent: 40 },
];

describe("ReconcileMissingInputsView", () => {
  it("says the values update a month that already has a saved result", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: false,
          missingAccountIds: ["a2"],
          missingExpenseIds: [],
        }}
        expenses={[]}
        holdings={[]}
        isUpdate
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByText(RECONCILE_MISSING_INPUTS_VIEW_COPY.bodyUpdate),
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
          missingExpenseIds: [],
        }}
        expenses={expenses}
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

  it("lists the expenses whose amount is missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: false,
          missingAccountIds: [],
          missingExpenseIds: ["e1"],
        }}
        expenses={expenses}
        holdings={holdings}
        missingCardIds={[]}
        missingHoldingIds={[]}
      />,
    );
    expect(
      screen.getByRole("list", {
        name: RECONCILE_MISSING_INPUTS_VIEW_COPY.expensesLabel,
      }).textContent,
    ).toBe("Rent");
  });

  it("omits the account list when no balance is missing", () => {
    render(
      <ReconcileMissingInputsView
        accounts={accounts}
        cards={[]}
        completeness={{
          isComplete: false,
          missingAccountIds: [],
          missingExpenseIds: ["e1"],
        }}
        expenses={expenses}
        holdings={holdings}
        missingCardIds={[]}
        missingHoldingIds={[]}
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
          { id: "visa", name: "Visa" },
          { id: "store", name: "Store card" },
        ]}
        completeness={{
          isComplete: true,
          missingAccountIds: [],
          missingExpenseIds: [],
        }}
        expenses={expenses}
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
          missingExpenseIds: [],
        }}
        expenses={expenses}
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
          missingExpenseIds: [],
        }}
        expenses={expenses}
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
          missingExpenseIds: [],
        }}
        expenses={[]}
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
          missingExpenseIds: [],
        }}
        expenses={[]}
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
