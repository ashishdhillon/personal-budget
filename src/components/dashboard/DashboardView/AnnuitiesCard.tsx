"use client";

import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import { totalMonthlyAmount } from "@/lib/annuity-totals";
import type { Annuity } from "@/lib/firebase/schema/annuities";
import { currencyFormatter } from "@/lib/formatters";

export interface AnnuitiesCardProps {
  annuities: Pick<Annuity, "monthlyAmount">[];
  status: DashboardCardStatus;
}

/** What the annuities come to each month. */
export function AnnuitiesCard({ annuities, status }: AnnuitiesCardProps) {
  const isEmpty = annuities.length === 0;

  return (
    <DashboardCard
      detail={
        isEmpty ? COPY.noAnnuities : COPY.annuitiesActive(annuities.length)
      }
      figure={
        isEmpty
          ? undefined
          : COPY.annuitiesMonthly(
              currencyFormatter.format(totalMonthlyAmount(annuities)),
            )
      }
      href="/annuities"
      status={status}
      title={APP_SHELL_COPY.linkAnnuities}
    />
  );
}
