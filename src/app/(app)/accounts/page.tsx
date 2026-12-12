"use client";

import { useState } from "react";

import { AccountsView } from "@/components/accounts/AccountsView";
import type { CreateAccountInput } from "@/components/accounts/CreateAccountDialog";
import { CreateAccountDialog } from "@/components/accounts/CreateAccountDialog";
import { useAuth } from "@/hooks/use-auth";
import { useReconciliationAccounts } from "@/hooks/use-reconciliation-accounts";
import { createReconciliationAccount } from "@/services/reconciliation-accounts";

export default function AccountsPage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const accountsQuery = useReconciliationAccounts(uid);
  const [accountDialogOpen, setAccountDialogOpen] = useState(false);

  if (authLoading || !user) {
    return null;
  }

  async function handleCreateAccount(input: CreateAccountInput) {
    await createReconciliationAccount(uid, {
      name: input.name,
      targetFloat: input.targetFloat,
      tier: input.type,
    });
  }

  return (
    <>
      <AccountsView
        accounts={accountsQuery.reconciliationAccounts}
        hasError={accountsQuery.error !== undefined}
        isLoading={accountsQuery.isLoading}
        onAddAccount={() => {
          setAccountDialogOpen(true);
        }}
      />
      <CreateAccountDialog
        open={accountDialogOpen}
        onOpenChange={setAccountDialogOpen}
        onSubmit={handleCreateAccount}
      />
    </>
  );
}
