"use client";

import { ACCOUNTS_PAGE_COPY } from "@/components/accounts/copy";
import { SetupSummaryRow } from "@/components/accounts/SetupSummaryRow";
import { Button } from "@/components/ui/button";
import {
  type ReconciliationAccount,
  ReconciliationAccountTier,
} from "@/lib/firebase/schema/reconciliation-accounts";
import { currencyFormatter } from "@/lib/formatters";

/** Most to least liquid: the order the account types are counted in. */
const TIER_ORDER = [
  ReconciliationAccountTier.ShortTerm,
  ReconciliationAccountTier.Reserve,
  ReconciliationAccountTier.LongTerm,
  ReconciliationAccountTier.Investment,
];

export interface AccountsViewProps {
  accounts: ReconciliationAccount[];
  /** The accounts subscription failed. */
  hasError?: boolean;
  /** The accounts are still loading. */
  isLoading?: boolean;
  onAddAccount: () => void;
  onDeleteAccount: (account: ReconciliationAccount) => void;
  onEditAccount: (account: ReconciliationAccount) => void;
}

export function AccountsView({
  accounts,
  hasError = false,
  isLoading = false,
  onAddAccount,
  onDeleteAccount,
  onEditAccount,
}: AccountsViewProps) {
  const typeCounts = TIER_ORDER.map((tier) => ({
    count: accounts.filter((account) => account.tier === tier).length,
    tier,
  })).filter(({ count }) => count > 0);
  const isReady = !isLoading && !hasError;

  return (
    <div className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-8">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">
          {ACCOUNTS_PAGE_COPY.title}
        </h1>
        <Button
          variant="ghost"
          size="sm"
          onClick={onAddAccount}
          aria-label={ACCOUNTS_PAGE_COPY.addAccountButton}
        >
          {ACCOUNTS_PAGE_COPY.headerAddButton}
        </Button>
      </div>

      {hasError && (
        <p role="alert" className="text-sm text-destructive">
          {ACCOUNTS_PAGE_COPY.loadError}
        </p>
      )}

      {isLoading && !hasError && (
        <p className="text-sm text-muted-foreground">
          {ACCOUNTS_PAGE_COPY.loading}
        </p>
      )}

      {isReady && (
        <section className="flex flex-col gap-3">
          <h2 className="text-xs font-semibold tracking-widest text-muted-foreground">
            {ACCOUNTS_PAGE_COPY.setupSectionHeading}
          </h2>

          <SetupSummaryRow
            label={ACCOUNTS_PAGE_COPY.accountsLabel}
            count={accounts.length}
            sublabel={
              typeCounts.length > 0
                ? ACCOUNTS_PAGE_COPY.accountsSublabel(typeCounts)
                : undefined
            }
          />

          {accounts.length === 0 && (
            <div className="rounded-lg border border-border bg-muted/40 px-4 py-6 text-center">
              <p className="text-sm font-medium">
                {ACCOUNTS_PAGE_COPY.emptyStateHeading}
              </p>
              <p className="mt-1 text-sm text-muted-foreground">
                {ACCOUNTS_PAGE_COPY.emptyStateBody}
              </p>
              <Button variant="outline" className="mt-4" onClick={onAddAccount}>
                {ACCOUNTS_PAGE_COPY.addAccountButton}
              </Button>
            </div>
          )}

          {accounts.length > 0 && (
            <>
              <ul
                aria-label={ACCOUNTS_PAGE_COPY.accountsLabel}
                className="divide-y rounded-lg border"
              >
                {accounts.map((account) => (
                  <li
                    key={account.id}
                    className="flex items-center justify-between gap-4 px-4 py-3 text-sm"
                  >
                    <div className="flex min-w-0 flex-col gap-0.5">
                      <span className="font-medium break-words">
                        {account.name}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {ACCOUNTS_PAGE_COPY.accountDetail(
                          ACCOUNTS_PAGE_COPY.tierLabels[account.tier],
                          account.targetFloat === undefined
                            ? undefined
                            : currencyFormatter.format(account.targetFloat),
                        )}
                      </span>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={ACCOUNTS_PAGE_COPY.editAriaLabel(
                          account.name,
                        )}
                        onClick={() => {
                          onEditAccount(account);
                        }}
                      >
                        {ACCOUNTS_PAGE_COPY.editButton}
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        aria-label={ACCOUNTS_PAGE_COPY.deleteAriaLabel(
                          account.name,
                        )}
                        onClick={() => {
                          onDeleteAccount(account);
                        }}
                      >
                        {ACCOUNTS_PAGE_COPY.deleteButton}
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
              <Button
                variant="outline"
                className="w-full"
                onClick={onAddAccount}
              >
                {ACCOUNTS_PAGE_COPY.addAccountButton}
              </Button>
            </>
          )}
        </section>
      )}
    </div>
  );
}
