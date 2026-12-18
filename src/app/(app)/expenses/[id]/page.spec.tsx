import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import ExpenseDetailPage from "@/app/(app)/expenses/[id]/page";
import { EXPENSE_DETAIL_VIEW_COPY } from "@/components/expenses/ExpenseDetailView/ExpenseDetailView.copy";
import { EXPENSE_HISTORY_SECTION_COPY } from "@/components/expenses/ExpenseHistorySection/ExpenseHistorySection.copy";
import { EXPENSE_SUMMARY_COPY } from "@/components/expenses/ExpenseSummary/ExpenseSummary.copy";
import { EXPENSE_TYPE_COPY } from "@/components/expenses/ExpenseType.copy";
import { ReconciliationExpenseType } from "@/lib/firebase/schema/reconciliation-expenses";

const mocks = vi.hoisted(() => ({
  useExpenseHistory: vi.fn(),
  useReconciliationExpenses: vi.fn(),
}));

vi.mock("next/navigation", () => ({ useParams: () => ({ id: "electric" }) }));
vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));
vi.mock("@/hooks/use-credit-cards", () => ({
  useCreditCards: () => ({ loadedCards: [] }),
}));
vi.mock("@/hooks/use-expense-history", () => ({
  useExpenseHistory: mocks.useExpenseHistory,
}));
vi.mock("@/hooks/use-reconciliation-expenses", () => ({
  useReconciliationExpenses: mocks.useReconciliationExpenses,
}));

const rent = {
  id: "rent",
  name: "Rent",
  type: ReconciliationExpenseType.StatementBalance,
  typicalAmount: 1800,
};
const electric = { ...rent, id: "electric", name: "Electric Bill" };

function mockExpenses(overrides: object) {
  mocks.useReconciliationExpenses.mockReturnValue({
    error: undefined,
    isLoading: false,
    reconciliationExpenses: [rent, electric],
    ...overrides,
  });
}

beforeEach(() => {
  vi.resetAllMocks();
  mocks.useExpenseHistory.mockReturnValue({
    hasError: false,
    history: undefined,
  });
  mockExpenses({});
});
afterEach(cleanup);

describe("ExpenseDetailPage", () => {
  it("shows the expense with the page's ID", () => {
    render(<ExpenseDetailPage />);
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe(
      "Electric Bill",
    );
  });

  it("loads that expense's history", () => {
    render(<ExpenseDetailPage />);
    expect(mocks.useExpenseHistory).toHaveBeenLastCalledWith(
      "uid-1",
      "electric",
    );
  });

  it("loads no history for an ID that matches no expense", () => {
    mockExpenses({ reconciliationExpenses: [rent] });
    render(<ExpenseDetailPage />);
    expect(mocks.useExpenseHistory).toHaveBeenLastCalledWith(
      "uid-1",
      undefined,
    );
  });

  it("shows the loaded history", () => {
    mocks.useExpenseHistory.mockReturnValue({
      hasError: false,
      history: {
        months: [{ amount: 845.5, estimated: false, month: "2026-11" }],
      },
    });
    render(<ExpenseDetailPage />);
    expect(screen.getByRole("listitem").textContent).toContain("$845.50");
  });

  it("shows that the history failed to load", () => {
    mocks.useExpenseHistory.mockReturnValue({
      hasError: true,
      history: undefined,
    });
    render(<ExpenseDetailPage />);
    expect(screen.getByRole("alert").textContent).toBe(
      EXPENSE_HISTORY_SECTION_COPY.loadError,
    );
  });

  it("shows that the expenses failed to load", () => {
    mockExpenses({ error: new Error("no"), reconciliationExpenses: [] });
    render(<ExpenseDetailPage />);
    expect(screen.getByRole("alert").textContent).toBe(
      EXPENSE_DETAIL_VIEW_COPY.loadError,
    );
  });

  it("says it is loading while the expenses load", () => {
    mockExpenses({ isLoading: true, reconciliationExpenses: [] });
    render(<ExpenseDetailPage />);
    expect(screen.getByText(EXPENSE_DETAIL_VIEW_COPY.loading)).toBeDefined();
  });

  it("shows an expense charged to a deleted card as Short-term", () => {
    mockExpenses({
      reconciliationExpenses: [
        {
          ...electric,
          cardId: "gone",
          type: ReconciliationExpenseType.NotSetAside,
        },
      ],
    });
    render(<ExpenseDetailPage />);
    expect(
      screen.getByText(
        EXPENSE_SUMMARY_COPY.detail(
          EXPENSE_TYPE_COPY.labels[ReconciliationExpenseType.StatementBalance],
          "$1,800.00",
        ),
      ),
    ).toBeDefined();
  });
});
