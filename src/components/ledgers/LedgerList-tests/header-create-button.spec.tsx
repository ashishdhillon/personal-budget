import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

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

describe("LedgerList — header create button", () => {
  const onNewLedger = vi.fn();
  const onEditLedger = vi.fn().mockResolvedValue(undefined);
  const onDeleteLedger = vi.fn();

  const headerButton = () =>
    screen.queryByRole("button", { name: LEDGERS_PAGE_COPY.newLedgerButton });

  it("is hidden while the empty state offers to create a ledger", () => {
    render(
      <LedgerList
        ledgers={[]}
        isLoading={false}
        onNewLedger={onNewLedger}
        onEditLedger={onEditLedger}
        onDeleteLedger={onDeleteLedger}
      />,
    );
    expect(headerButton()).toBeNull();
  });

  it("is shown while ledgers load", () => {
    render(
      <LedgerList
        ledgers={[]}
        isLoading={true}
        onNewLedger={onNewLedger}
        onEditLedger={onEditLedger}
        onDeleteLedger={onDeleteLedger}
      />,
    );
    expect(headerButton()).not.toBeNull();
  });

  it("is shown when ledgers failed to load", () => {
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
    expect(headerButton()).not.toBeNull();
  });

  it("is shown in the header and the mobile footer once there is a ledger", () => {
    render(
      <LedgerList
        ledgers={[makeLedger()]}
        isLoading={false}
        onNewLedger={onNewLedger}
        onEditLedger={onEditLedger}
        onDeleteLedger={onDeleteLedger}
      />,
    );
    expect(
      screen.getAllByRole("button", {
        name: LEDGERS_PAGE_COPY.newLedgerButton,
      }),
    ).toHaveLength(2);
  });
});
