"use client";

import { ANNUITY_LIST_COPY } from "@/components/annuities/copy";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { monthsRemaining } from "@/lib/annuity-term";
import type { Annuity } from "@/lib/firebase/schema/annuities";

const currencyFormatter = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

interface AnnuityListViewProps {
  annuities: Annuity[];
  isLoading: boolean;
  onNewAnnuity: () => void;
}

export function AnnuityListView({
  annuities,
  isLoading,
  onNewAnnuity,
}: AnnuityListViewProps) {
  const now = new Date();
  const rows = annuities.map((annuity) => ({
    annuity,
    remaining: monthsRemaining(annuity, now),
  }));

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <h1 className="text-2xl font-semibold tracking-tight">
          {ANNUITY_LIST_COPY.title}
        </h1>
        <Button onClick={onNewAnnuity}>
          {ANNUITY_LIST_COPY.newAnnuityButton}
        </Button>
      </div>

      {isLoading ? (
        <Card>
          <div className="flex flex-col gap-2 p-4">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        </Card>
      ) : annuities.length === 0 ? (
        <p className="py-8 text-center text-muted-foreground">
          {ANNUITY_LIST_COPY.emptyStateMessage}
        </p>
      ) : (
        <Card className="overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b bg-muted/50 text-left text-xs font-medium uppercase tracking-wide text-muted-foreground">
                <th className="px-4 py-3">{ANNUITY_LIST_COPY.columnName}</th>
                <th className="px-4 py-3 text-right">
                  {ANNUITY_LIST_COPY.columnMonthly}
                </th>
                <th className="px-4 py-3 text-right">
                  {ANNUITY_LIST_COPY.columnTerm}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ annuity, remaining }) => (
                <tr key={annuity.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-medium">{annuity.name}</td>
                  <td className="px-4 py-3 text-right font-mono">
                    {currencyFormatter.format(annuity.monthlyAmount)}/mo
                  </td>
                  <td className="px-4 py-3 text-right text-muted-foreground">
                    {remaining !== undefined
                      ? `${String(remaining)} ${ANNUITY_LIST_COPY.termSuffix}`
                      : ANNUITY_LIST_COPY.indefiniteTerm}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
