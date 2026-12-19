"use client";

import {
  AccountsCard,
  type AccountsCardProps,
} from "@/components/dashboard/DashboardView/AccountsCard";
import {
  AnnuitiesCard,
  type AnnuitiesCardProps,
} from "@/components/dashboard/DashboardView/AnnuitiesCard";
import { DASHBOARD_VIEW_COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import {
  ExpensesCard,
  type ExpensesCardProps,
} from "@/components/dashboard/DashboardView/ExpensesCard";
import {
  GoalsCard,
  type GoalsCardProps,
} from "@/components/dashboard/DashboardView/GoalsCard";
import {
  InvestmentsCard,
  type InvestmentsCardProps,
} from "@/components/dashboard/DashboardView/InvestmentsCard";
import {
  LedgersCard,
  type LedgersCardProps,
} from "@/components/dashboard/DashboardView/LedgersCard";
import {
  ReconcileCard,
  type ReconcileCardProps,
} from "@/components/dashboard/DashboardView/ReconcileCard";

/** Each area's figures, loading and failing on their own. */
export interface DashboardViewProps {
  accounts: AccountsCardProps;
  annuities: AnnuitiesCardProps;
  expenses: ExpensesCardProps;
  goals: GoalsCardProps;
  investments: InvestmentsCardProps;
  ledgers: LedgersCardProps;
  reconcile: ReconcileCardProps;
}

/** Every area's main figures on one page, money first and setup last. */
export function DashboardView({
  accounts,
  annuities,
  expenses,
  goals,
  investments,
  ledgers,
  reconcile,
}: DashboardViewProps) {
  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8">
      <h1 className="text-2xl font-semibold tracking-tight">
        {DASHBOARD_VIEW_COPY.title}
      </h1>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <LedgersCard {...ledgers} />
        <GoalsCard {...goals} />
        <ReconcileCard {...reconcile} />
        <InvestmentsCard {...investments} />
        <AccountsCard {...accounts} />
        <ExpensesCard {...expenses} />
        <AnnuitiesCard {...annuities} />
      </div>
    </div>
  );
}
