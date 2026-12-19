import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  AccountsView,
  type AccountsViewProps,
} from "@/components/accounts/AccountsView";
import { ACCOUNTS_PAGE_COPY } from "@/components/accounts/copy";
import { PAGE_BREADCRUMB_COPY } from "@/components/breadcrumb/PageBreadcrumb";
import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";
import { currencyFormatter } from "@/lib/formatters";

afterEach(cleanup);

function makeAccount(
  overrides: Partial<ReconciliationAccount> = {},
): ReconciliationAccount {
  return {
    id: "account-1",
    name: "Pursue Checking",
    tier: ReconciliationAccountTier.ShortTerm,
    ...overrides,
  };
}

function renderView(props: Partial<AccountsViewProps> = {}) {
  return render(
    <AccountsView
      accounts={[]}
      onAddAccount={() => undefined}
      onDeleteAccount={() => undefined}
      onEditAccount={() => undefined}
      {...props}
    />,
  );
}

describe("AccountsView", () => {
  it("has a breadcrumb back to the dashboard", () => {
    renderView();
    expect(
      screen.getByRole("navigation", { name: PAGE_BREADCRUMB_COPY.navLabel })
        .textContent,
    ).toBe(`${PAGE_BREADCRUMB_COPY.dashboard} / ${ACCOUNTS_PAGE_COPY.title}`);
  });

  it("shows the Accounts title as an h1 heading", () => {
    renderView();
    expect(
      screen.getByRole("heading", { level: 1, name: ACCOUNTS_PAGE_COPY.title }),
    ).toBeDefined();
  });

  it("shows the setup section heading", () => {
    renderView();
    expect(
      screen.getByText(ACCOUNTS_PAGE_COPY.setupSectionHeading),
    ).toBeDefined();
  });

  it("shows the account count", () => {
    renderView({
      accounts: [
        makeAccount({ id: "1" }),
        makeAccount({ id: "2" }),
        makeAccount({ id: "3" }),
      ],
    });
    expect(
      screen.getByText(ACCOUNTS_PAGE_COPY.configuredCount(3)),
    ).toBeDefined();
  });

  it("counts only the account types the user has, most liquid first", () => {
    renderView({
      accounts: [
        makeAccount({ id: "1", tier: ReconciliationAccountTier.Investment }),
        makeAccount({ id: "2", tier: ReconciliationAccountTier.Reserve }),
        makeAccount({ id: "3", tier: ReconciliationAccountTier.ShortTerm }),
        makeAccount({ id: "4", tier: ReconciliationAccountTier.ShortTerm }),
      ],
    });
    expect(
      screen.getByText(
        ACCOUNTS_PAGE_COPY.accountsSublabel([
          { count: 2, tier: ReconciliationAccountTier.ShortTerm },
          { count: 1, tier: ReconciliationAccountTier.Reserve },
          { count: 1, tier: ReconciliationAccountTier.Investment },
        ]),
      ),
    ).toBeDefined();
  });

  it("shows no type counts without accounts", () => {
    const { container } = renderView({ accounts: [] });
    expect(container.textContent).toContain(
      `${ACCOUNTS_PAGE_COPY.configuredCount(0)}${ACCOUNTS_PAGE_COPY.emptyStateHeading}`,
    );
  });

  it("lists each account with its tier", () => {
    renderView({
      accounts: [
        makeAccount({
          id: "1",
          name: "Employer 401k",
          tier: ReconciliationAccountTier.Investment,
        }),
      ],
    });
    const list = screen.getByRole("list", {
      name: ACCOUNTS_PAGE_COPY.accountsLabel,
    });
    expect(list.textContent).toContain("Employer 401k");
    expect(list.textContent).toContain(
      ACCOUNTS_PAGE_COPY.tierLabels[ReconciliationAccountTier.Investment],
    );
  });

  it("shows the empty state when there are no accounts", () => {
    renderView();
    expect(
      screen.getByText(ACCOUNTS_PAGE_COPY.emptyStateHeading),
    ).toBeDefined();
  });

  it("hides the empty state when accounts are populated", () => {
    renderView({ accounts: [makeAccount()] });
    expect(screen.queryByText(ACCOUNTS_PAGE_COPY.emptyStateHeading)).toBeNull();
  });

  it("calls onAddAccount when the add account button is clicked", () => {
    const onAddAccount = vi.fn();
    renderView({ onAddAccount });
    fireEvent.click(screen.getByText(ACCOUNTS_PAGE_COPY.addAccountButton));
    expect(onAddAccount).toHaveBeenCalledTimes(1);
  });

  it.each([2000, 0])("shows a target float of %d next to the tier", (float) => {
    renderView({ accounts: [makeAccount({ targetFloat: float })] });
    const list = screen.getByRole("list", {
      name: ACCOUNTS_PAGE_COPY.accountsLabel,
    });
    expect(list.textContent).toContain(currencyFormatter.format(float));
  });

  it("calls onEditAccount with the account of the clicked row", () => {
    const onEditAccount = vi.fn();
    const savings = makeAccount({ id: "2", name: "Alley Savings" });
    renderView({ accounts: [makeAccount(), savings], onEditAccount });
    fireEvent.click(
      screen.getByRole("button", {
        name: ACCOUNTS_PAGE_COPY.editAriaLabel("Alley Savings"),
      }),
    );
    expect(onEditAccount).toHaveBeenCalledExactlyOnceWith(savings);
  });

  it("calls onDeleteAccount with the account of the clicked row", () => {
    const onDeleteAccount = vi.fn();
    const savings = makeAccount({ id: "2", name: "Alley Savings" });
    renderView({ accounts: [makeAccount(), savings], onDeleteAccount });
    fireEvent.click(
      screen.getByRole("button", {
        name: ACCOUNTS_PAGE_COPY.deleteAriaLabel("Alley Savings"),
      }),
    );
    expect(onDeleteAccount).toHaveBeenCalledExactlyOnceWith(savings);
  });

  it("shows the loading message instead of the empty state while loading", () => {
    renderView({ isLoading: true });
    expect(screen.getByText(ACCOUNTS_PAGE_COPY.loading)).toBeDefined();
    expect(screen.queryByText(ACCOUNTS_PAGE_COPY.emptyStateHeading)).toBeNull();
  });

  it("shows the load error instead of the empty state when loading fails", () => {
    renderView({ hasError: true });
    expect(screen.getByRole("alert").textContent).toBe(
      ACCOUNTS_PAGE_COPY.loadError,
    );
    expect(screen.queryByText(ACCOUNTS_PAGE_COPY.emptyStateHeading)).toBeNull();
  });
});
