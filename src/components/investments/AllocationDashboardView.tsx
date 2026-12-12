"use client";

import { Bar } from "@/components/ui/bar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { InvestmentAccount } from "@/lib/firebase/schema/investments";

import { TARGET_ALLOCATION_COPY } from "./copy";

export interface AllocationDashboardViewProps {
  accounts: InvestmentAccount[];
}

export function AllocationDashboardView({
  accounts,
}: AllocationDashboardViewProps) {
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
            {TARGET_ALLOCATION_COPY.noAccountsConfigured}
          </p>
        ) : (
          accounts.map((account) => (
            <div key={account.id} className="flex flex-col gap-1">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium">{account.name}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {account.targetPercent}%
                </span>
              </div>
              <Bar
                value={account.targetPercent}
                aria-label={TARGET_ALLOCATION_COPY.barLabel(account.name)}
              />
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
}
