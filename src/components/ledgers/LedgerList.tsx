"use client";

import { PageBreadcrumb } from "@/components/breadcrumb/PageBreadcrumb";
import { LEDGERS_PAGE_COPY } from "@/components/ledgers/copy";
import { LedgerListItem } from "@/components/ledgers/LedgerListItem";
import { LedgerListMobileItem } from "@/components/ledgers/LedgerListMobileItem";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { currencyFormatter } from "@/lib/formatters";
import { hasInvestmentSplit } from "@/lib/ledgers/investment-split";
import { totalLedgerBalance } from "@/lib/ledgers/ledger-totals";
import type { Ledger, UpdateLedgerInput } from "@/lib/types";

interface LedgerListProps {
  ledgers: Ledger[];
  /** The ledgers failed to load. */
  hasError?: boolean;
  isLoading: boolean;
  onNewLedger: () => void;
  onEditLedger: (id: string, data: UpdateLedgerInput) => Promise<void>;
  onDeleteLedger: (id: string) => void;
}

export function LedgerList({
  ledgers,
  hasError = false,
  isLoading,
  onNewLedger,
  onEditLedger,
  onDeleteLedger,
}: LedgerListProps) {
  const totalBalance = totalLedgerBalance(ledgers);

  const showEmptyState = !isLoading && !hasError && ledgers.length === 0;
  const showSplit = ledgers.some(hasInvestmentSplit);

  const summaryLine = LEDGERS_PAGE_COPY.headerSummary(
    ledgers.length,
    currencyFormatter.format(totalBalance),
  );

  return (
    <div className="flex flex-col gap-6">
      <PageBreadcrumb current={LEDGERS_PAGE_COPY.title} />
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            {LEDGERS_PAGE_COPY.title}
          </h1>
          {!isLoading && !hasError && (
            <p className="mt-1 text-sm text-muted-foreground">{summaryLine}</p>
          )}
        </div>
        <div className="flex items-center gap-2">
          {/* eslint-disable-next-line @typescript-eslint/no-empty-function */}
          <Button variant="outline" onClick={() => {}}>
            {LEDGERS_PAGE_COPY.importButton}
          </Button>
          {/* The empty state has its own create button. */}
          {!showEmptyState && (
            <Button onClick={onNewLedger}>
              {LEDGERS_PAGE_COPY.newLedgerButton}
            </Button>
          )}
        </div>
      </div>

      {/* Loading state */}
      {isLoading ? (
        <Card>
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </Card>
      ) : hasError ? (
        <p role="alert" className="text-sm text-destructive">
          {LEDGERS_PAGE_COPY.loadError}
        </p>
      ) : showEmptyState ? (
        /* Empty state */
        <div className="flex flex-col items-center gap-4 py-8 text-center">
          <div>
            <p className="font-medium">{LEDGERS_PAGE_COPY.emptyStateMessage}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {LEDGERS_PAGE_COPY.emptyStateDescription}
            </p>
          </div>
          <Button onClick={onNewLedger}>
            {LEDGERS_PAGE_COPY.emptyStateCreateButton}
          </Button>
        </div>
      ) : (
        <>
          {/* Desktop table — hidden on mobile */}
          {/* Below the page's full width the table scrolls inside its card,
              so no column is cut off. */}
          <Card className="hidden overflow-hidden md:block">
            <div className="relative overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    <th className="w-[30%] px-4 py-3">
                      {LEDGERS_PAGE_COPY.columnLedger}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {LEDGERS_PAGE_COPY.columnCash}
                    </th>
                    {showSplit && (
                      <>
                        <th className="px-4 py-3 text-right">
                          {LEDGERS_PAGE_COPY.columnInvestment}
                        </th>
                        <th className="w-[25%] px-4 py-3">
                          {LEDGERS_PAGE_COPY.columnCapUsage}
                        </th>
                      </>
                    )}
                    <th className="px-4 py-3 text-right">
                      {LEDGERS_PAGE_COPY.columnTotal}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {LEDGERS_PAGE_COPY.columnGoals}
                    </th>
                    <th className="px-4 py-3 text-right">
                      {LEDGERS_PAGE_COPY.columnActivity}
                    </th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody>
                  {ledgers.map((ledger) => (
                    <LedgerListItem
                      key={ledger.id}
                      ledger={ledger}
                      showSplit={showSplit}
                      onEdit={onEditLedger}
                      onDelete={onDeleteLedger}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile layout — hidden on desktop */}
          <div className="md:hidden">
            {/* Hero row */}
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-sm text-muted-foreground">
                  {LEDGERS_PAGE_COPY.mobileTotalLabel}
                </p>
                <p className="font-mono text-3xl font-semibold">
                  {currencyFormatter.format(totalBalance)}
                </p>
              </div>
              <span className="rounded-full border px-3 py-1 text-sm text-muted-foreground">
                {ledgers.length} {ledgers.length === 1 ? "ledger" : "ledgers"}
              </span>
            </div>

            {/* Card list */}
            <Card className="overflow-hidden">
              <ul>
                {ledgers.map((ledger, index) => (
                  <LedgerListMobileItem
                    key={ledger.id}
                    ledger={ledger}
                    isLast={index === ledgers.length - 1}
                  />
                ))}
              </ul>
            </Card>

            {/* Sticky footer */}
            <div className="fixed bottom-0 left-0 right-0 border-t bg-background p-4">
              <Button className="h-11 w-full" onClick={onNewLedger}>
                {LEDGERS_PAGE_COPY.newLedgerButton}
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
