import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";

import { LEDGER_DETAIL_COPY } from "@/components/ledger-detail/copy";
import { LedgerDetailView } from "@/components/ledger-detail/LedgerDetailView";
import {
  baseProps,
  makeSimpleLedger,
  makeTransaction,
} from "@/components/ledger-detail/LedgerDetailView-tests/fixtures";
import { EDIT_LEDGER_DIALOG_COPY } from "@/components/ledgers/copy";

afterEach(cleanup);

/** Names of the header's deposit and expense buttons that are on screen. */
const headerActions = () =>
  [
    LEDGER_DETAIL_COPY.addDepositButton,
    LEDGER_DETAIL_COPY.addExpenseButton,
  ].filter((name) => screen.queryByRole("button", { name }) !== null);

const bothActions = [
  LEDGER_DETAIL_COPY.addDepositButton,
  LEDGER_DETAIL_COPY.addExpenseButton,
];

describe("LedgerDetailView — header actions", () => {
  it("leave deposit and expense to the next steps while those show", () => {
    render(<LedgerDetailView {...baseProps} ledger={makeSimpleLedger()} />);
    expect(headerActions()).toEqual([]);
  });

  it("keep the edit button while the next steps show", () => {
    render(<LedgerDetailView {...baseProps} ledger={makeSimpleLedger()} />);
    expect(
      screen.getByRole("button", {
        name: `${EDIT_LEDGER_DIALOG_COPY.editButton} Test Ledger`,
      }),
    ).toBeDefined();
  });

  it("offer deposit and expense once the ledger has a transaction", () => {
    render(
      <LedgerDetailView
        {...baseProps}
        ledger={makeSimpleLedger()}
        transactions={[makeTransaction()]}
      />,
    );
    expect(headerActions()).toEqual(bothActions);
  });

  it("offer deposit and expense for an empty ledger with a cash cap", () => {
    render(
      <LedgerDetailView
        {...baseProps}
        ledger={makeSimpleLedger({ cashCap: 500 })}
      />,
    );
    expect(headerActions()).toEqual(bothActions);
  });

  it.each(["loading", "error"] as const)(
    "offer deposit and expense when transactions are in the %s state",
    (transactionsState) => {
      render(
        <LedgerDetailView
          {...baseProps}
          ledger={makeSimpleLedger()}
          transactionsState={transactionsState}
        />,
      );
      expect(headerActions()).toEqual(bothActions);
    },
  );
});
