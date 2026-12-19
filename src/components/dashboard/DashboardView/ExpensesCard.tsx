"use client";

import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";

export interface ExpensesCardProps {
  count: number;
  status: DashboardCardStatus;
}

/** How many recurring expenses there are. */
export function ExpensesCard({ count, status }: ExpensesCardProps) {
  return (
    <DashboardCard
      detail={count === 0 ? COPY.noExpenses : undefined}
      figure={count === 0 ? undefined : COPY.expenseCount(count)}
      href="/expenses"
      status={status}
      title={APP_SHELL_COPY.linkExpenses}
    />
  );
}
