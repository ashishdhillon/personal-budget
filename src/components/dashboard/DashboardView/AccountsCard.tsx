"use client";

import { accountTypeCounts } from "@/components/accounts/account-type-counts";
import { ACCOUNTS_PAGE_COPY } from "@/components/accounts/copy";
import { APP_SHELL_COPY } from "@/components/app-shell/copy";
import {
  DashboardCard,
  type DashboardCardStatus,
} from "@/components/dashboard/DashboardCard";
import { DASHBOARD_VIEW_COPY as COPY } from "@/components/dashboard/DashboardView/DashboardView.copy";
import type { ReconciliationAccount } from "@/lib/firebase/schema/reconciliation-accounts";

export interface AccountsCardProps {
  accounts: ReconciliationAccount[];
  status: DashboardCardStatus;
}

/** How many accounts are set up, and of which types. */
export function AccountsCard({ accounts, status }: AccountsCardProps) {
  const isEmpty = accounts.length === 0;

  return (
    <DashboardCard
      detail={
        isEmpty
          ? COPY.noAccounts
          : ACCOUNTS_PAGE_COPY.accountsSublabel(accountTypeCounts(accounts))
      }
      figure={
        isEmpty
          ? undefined
          : ACCOUNTS_PAGE_COPY.configuredCount(accounts.length)
      }
      href="/accounts"
      status={status}
      title={APP_SHELL_COPY.linkAccounts}
    />
  );
}
