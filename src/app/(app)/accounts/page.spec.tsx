import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import AccountsPage from "@/app/(app)/accounts/page";
import {
  ACCOUNTS_PAGE_COPY,
  CREATE_ACCOUNT_DIALOG_COPY,
} from "@/components/accounts/copy";
import { DELETE_ACCOUNT_DIALOG_COPY } from "@/components/accounts/DeleteAccountDialog.copy";
import { EDIT_ACCOUNT_DIALOG_COPY } from "@/components/accounts/EditAccountDialog.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const mocks = vi.hoisted(() => ({
  create: vi.fn(),
  remove: vi.fn(),
  update: vi.fn(),
}));

// Has its own spec and loads its own data.
vi.mock("@/components/credit-cards/CreditCardSection", () => ({
  CreditCardSection: () => null,
}));

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));

vi.mock("@/hooks/use-reconciliation-accounts", () => ({
  useReconciliationAccounts: () => ({
    error: undefined,
    isLoading: false,
    reconciliationAccounts: [
      { id: "a1", name: "Checking", targetFloat: 2000, tier: "short-term" },
      { id: "a2", name: "Old 401k", tier: "investment" },
    ],
  }),
}));

vi.mock("@/services/reconciliation-accounts", () => ({
  createReconciliationAccount: mocks.create,
  deleteReconciliationAccount: mocks.remove,
  updateReconciliationAccount: mocks.update,
}));

beforeEach(() => {
  vi.resetAllMocks();
});

afterEach(cleanup);

function clickButton(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

describe("AccountsPage", () => {
  it("saves a new type to the chosen account", async () => {
    render(<AccountsPage />);
    clickButton(ACCOUNTS_PAGE_COPY.editAriaLabel("Checking"));
    fireEvent.change(
      screen.getByLabelText(CREATE_ACCOUNT_DIALOG_COPY.typeLabel),
      { target: { value: ReconciliationAccountTier.Reserve } },
    );
    clickButton(EDIT_ACCOUNT_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(mocks.update).toHaveBeenCalledExactlyOnceWith("uid-1", "a1", {
        name: "Checking",
        targetFloat: 2000,
        tier: ReconciliationAccountTier.Reserve,
      });
    });
  });

  it("deletes an Investment account once confirmed", async () => {
    render(<AccountsPage />);
    clickButton(ACCOUNTS_PAGE_COPY.deleteAriaLabel("Old 401k"));
    clickButton(DELETE_ACCOUNT_DIALOG_COPY.confirmButton);
    await waitFor(() => {
      expect(mocks.remove).toHaveBeenCalledExactlyOnceWith("uid-1", "a2");
    });
  });

  it("closes the edit dialog once the changes are saved", async () => {
    render(<AccountsPage />);
    clickButton(ACCOUNTS_PAGE_COPY.editAriaLabel("Checking"));
    clickButton(EDIT_ACCOUNT_DIALOG_COPY.submitButton);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("closes the delete dialog once the account is deleted", async () => {
    render(<AccountsPage />);
    clickButton(ACCOUNTS_PAGE_COPY.deleteAriaLabel("Checking"));
    clickButton(DELETE_ACCOUNT_DIALOG_COPY.confirmButton);
    await waitFor(() => {
      expect(screen.queryByRole("dialog")).toBeNull();
    });
  });

  it("shows an error in the dialog when the delete fails", async () => {
    mocks.remove.mockRejectedValue(new Error("network"));
    render(<AccountsPage />);
    clickButton(ACCOUNTS_PAGE_COPY.deleteAriaLabel("Checking"));
    clickButton(DELETE_ACCOUNT_DIALOG_COPY.confirmButton);
    expect((await screen.findByRole("alert")).textContent).toBe(
      DELETE_ACCOUNT_DIALOG_COPY.deleteError,
    );
  });
});
