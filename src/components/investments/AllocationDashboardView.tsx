"use client";

import { Bar } from "@/components/ui/bar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";
import { validateAllocationRatios } from "@/lib/reconciliation/allocation-validation";

import { TARGET_ALLOCATION_COPY } from "./copy";

export interface AllocationDashboardViewProps {
  accounts: InvestmentAccount[];
  onAdd: () => void;
  onDelete: (account: InvestmentAccount) => void;
  onEdit: (account: InvestmentAccount) => void;
}

export function AllocationDashboardView({
  accounts,
  onAdd,
  onDelete,
  onEdit,
}: AllocationDashboardViewProps) {
  const totalPercent =
    Math.round(accounts.reduce((sum, a) => sum + a.targetPercent, 0) * 100) /
    100;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-sm font-semibold">
          {TARGET_ALLOCATION_COPY.title}
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {accounts.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {TARGET_ALLOCATION_COPY.noHoldings}
          </p>
        ) : (
          accounts.map((account) => (
            <div key={account.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 font-medium break-words">
                  {account.name}
                </span>
                <div className="flex shrink-0 items-center gap-2">
                  <span className="font-mono text-xs text-muted-foreground">
                    {account.targetPercent}%
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={TARGET_ALLOCATION_COPY.editLabel(account.name)}
                    onClick={() => {
                      onEdit(account);
                    }}
                  >
                    {TARGET_ALLOCATION_COPY.editButton}
                  </Button>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    aria-label={TARGET_ALLOCATION_COPY.deleteLabel(
                      account.name,
                    )}
                    onClick={() => {
                      onDelete(account);
                    }}
                  >
                    {TARGET_ALLOCATION_COPY.deleteButton}
                  </Button>
                </div>
              </div>
              <Bar
                value={account.targetPercent}
                aria-label={TARGET_ALLOCATION_COPY.barLabel(account.name)}
              />
            </div>
          ))
        )}

        {accounts.length > 0 && !validateAllocationRatios(accounts) && (
          <p className="text-sm text-muted-foreground">
            {TARGET_ALLOCATION_COPY.totalNotFull(totalPercent)}
          </p>
        )}

        <Button
          type="button"
          variant="outline"
          className="self-start"
          onClick={onAdd}
        >
          {TARGET_ALLOCATION_COPY.addButton}
        </Button>
      </CardContent>
    </Card>
  );
}
