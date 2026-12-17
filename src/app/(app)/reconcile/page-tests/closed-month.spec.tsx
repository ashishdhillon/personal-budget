import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reconciliationState,
  renderPage,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_BALANCE_INPUTS_COPY } from "@/components/reconcile/ReconcileBalanceInputsView.copy";
import { RECONCILE_CLOSED_INPUTS_VIEW_COPY } from "@/components/reconcile/ReconcileClosedInputsView.copy";
import { RECONCILE_CLOSED_MONTH_VIEW_COPY } from "@/components/reconcile/ReconcileClosedMonthView.copy";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";
import { RECONCILE_VIEW_COPY } from "@/components/reconcile/ReconcileView.copy";
import { localDateFormatter } from "@/lib/dates";
import {
  makeClosedMonth,
  makeReconciliation,
} from "@/lib/reconciliation/fixtures";
import { MonthClosedError } from "@/lib/reconciliation/month-closed-error";
import {
  getReconciliationStatus,
  patchReconciliation,
} from "@/services/reconciliations";

const mockUseReconciliation = vi.fn();
const mockUseStoredReconciliation = vi.fn();

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: (...args: unknown[]): unknown =>
    mockUseReconciliation(...args),
}));

vi.mock("@/hooks/use-stored-reconciliation", () => ({
  useStoredReconciliation: (...args: unknown[]): unknown =>
    mockUseStoredReconciliation(...args),
}));

vi.mock("@/services/reconciliation-expenses", () => ({
  createReconciliationExpense: vi.fn(),
  updateReconciliationExpense: vi.fn(),
}));

vi.mock("@/services/reconciliations", () => ({
  getReconciliation: vi.fn(),
  getReconciliationStatus: vi.fn(),
  patchReconciliation: vi.fn(),
}));

// December 2026 is open; November ended everywhere at 12:00 UTC on Dec 1st.
const NOW = new Date("2026-12-16T09:00:00.000Z");

const closedNovember = makeReconciliation({
  accountBalances: { "account-a": 5000 },
  closed: makeClosedMonth({ closedAt: NOW }),
  month: "2026-11",
});
const openNovember = makeReconciliation({ month: "2026-11" });

/** Stores `november` for November and nothing for any other month. */
function storeNovember(november: ReturnType<typeof makeReconciliation> | null) {
  mockUseStoredReconciliation.mockImplementation((_uid, month: string) =>
    storedState(month === "2026-11" ? november : null),
  );
}

function showNovember() {
  renderPage();
  fireEvent.click(
    screen.getByRole("button", {
      name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
    }),
  );
}

function expensesList() {
  return screen.getByRole("list", {
    name: RECONCILE_CLOSED_INPUTS_VIEW_COPY.expensesHeading,
  });
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
  mockUseReconciliation.mockReturnValue(reconciliationState(true));
  storeNovember(closedNovember);
  // The server hasn't answered yet unless a test says otherwise.
  vi.mocked(getReconciliationStatus).mockReturnValue(
    new Promise(() => undefined),
  );
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

describe("ReconcilePage — a closed month", () => {
  it("says when it closed", () => {
    showNovember();
    expect(
      screen.getByText(
        RECONCILE_CLOSED_MONTH_VIEW_COPY.closedOn(
          localDateFormatter.format(NOW),
        ),
      ),
    ).toBeDefined();
  });

  it("has no inputs to change", () => {
    showNovember();
    expect(
      screen.queryByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
      ),
    ).toBeNull();
  });

  it("shows each bill at the amount it counted", () => {
    showNovember();
    expect(expensesList().textContent).toContain("Rent$1,900.00");
  });

  it("marks a bill it estimated", () => {
    showNovember();
    expect(screen.getByText("Electric").closest("li")?.textContent).toContain(
      RECONCILE_CLOSED_INPUTS_VIEW_COPY.estimatedMarker,
    );
  });

  it("doesn't mark a bill that was entered", () => {
    showNovember();
    expect(screen.getByText("Rent").closest("li")?.textContent).not.toContain(
      RECONCILE_CLOSED_INPUTS_VIEW_COPY.estimatedMarker,
    );
  });

  it("shows the rows by the names they had when it closed", () => {
    showNovember();
    expect(
      screen.getByRole("list", {
        name: RECONCILE_CLOSED_INPUTS_VIEW_COPY.holdingsHeading,
      }).textContent,
    ).toContain("Index Fund$6,650.00");
  });
});

describe("ReconcilePage — an ended month not closed yet", () => {
  it("waits for it to close", () => {
    storeNovember(openNovember);
    showNovember();
    expect(screen.getByText(RECONCILE_VIEW_COPY.loading)).toBeDefined();
  });

  it("asks the server to close it", () => {
    storeNovember(openNovember);
    showNovember();
    expect(getReconciliationStatus).toHaveBeenCalledExactlyOnceWith("2026-11");
  });

  it("stays open if the server hasn't ended it", async () => {
    storeNovember(openNovember);
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: false,
      reconciliation: openNovember,
    });
    showNovember();
    expect(
      await screen.findByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
      ),
    ).toBeDefined();
  });
});

describe("ReconcilePage — an ended month the server couldn't close", () => {
  it("says it can no longer be changed", async () => {
    storeNovember(openNovember);
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: true,
      reconciliation: openNovember,
    });
    showNovember();
    expect(
      await screen.findByText(
        RECONCILE_CLOSED_MONTH_VIEW_COPY.unshowable("November 2026"),
      ),
    ).toBeDefined();
  });
});

describe("ReconcilePage — a month the server refuses edits to", () => {
  it("turns read-only", async () => {
    // The server's clock says it is open, but has passed the end by the edit.
    storeNovember(openNovember);
    vi.mocked(getReconciliationStatus).mockResolvedValue({
      hasEnded: false,
      reconciliation: openNovember,
    });
    vi.mocked(patchReconciliation).mockRejectedValue(
      new MonthClosedError("2026-11"),
    );
    showNovember();
    fireEvent.change(
      await screen.findByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
      ),
      { target: { value: "4200" } },
    );
    expect(
      await screen.findByText(
        RECONCILE_CLOSED_MONTH_VIEW_COPY.unshowable("November 2026"),
        undefined,
        { timeout: 3000 },
      ),
    ).toBeDefined();
  });
});

describe("ReconcilePage — a closed month the browser thinks is open", () => {
  it("is read-only all the same", () => {
    // Still November in nearly every zone, so the page opens on it.
    vi.setSystemTime(new Date("2026-11-30T12:00:00.000Z"));
    renderPage();
    expect(
      screen.queryByLabelText(
        RECONCILE_BALANCE_INPUTS_COPY.accountBalanceAriaLabel("Checking"),
      ),
    ).toBeNull();
  });
});

describe("ReconcilePage — a closed month whose record can't be read", () => {
  it("says so, and waits for nothing", () => {
    storeNovember(
      makeReconciliation({ closedUnreadable: true, month: "2026-11" }),
    );
    showNovember();
    expect(
      screen.getByText(
        RECONCILE_CLOSED_MONTH_VIEW_COPY.unshowable("November 2026"),
      ),
    ).toBeDefined();
  });
});

describe("ReconcilePage — an ended month with nothing entered", () => {
  it("says it can no longer be changed", () => {
    storeNovember(null);
    showNovember();
    expect(
      screen.getByText(
        RECONCILE_CLOSED_MONTH_VIEW_COPY.nothingEntered("November 2026"),
      ),
    ).toBeDefined();
  });
});
