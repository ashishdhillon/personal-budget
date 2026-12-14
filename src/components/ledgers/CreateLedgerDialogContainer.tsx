"use client";

import { useAuth } from "@/hooks/use-auth";
import { useCreateLedger } from "@/hooks/use-create-ledger";
import type { CreateLedgerInput } from "@/lib/types";

import { CreateLedgerDialog } from "./CreateLedgerDialog";

export interface CreateLedgerDialogContainerProps {
  open: boolean;
  onClose: () => void;
  onCreated: (ledgerId: string) => void;
}

export function CreateLedgerDialogContainer({
  open,
  onClose,
  onCreated,
}: CreateLedgerDialogContainerProps) {
  const { user } = useAuth();
  const { mutateAsync, isPending } = useCreateLedger(user?.uid ?? "");

  const handleSubmit = async (data: CreateLedgerInput): Promise<void> => {
    const ledger = await mutateAsync(data);
    onCreated(ledger.id);
  };

  return (
    <CreateLedgerDialog
      open={open}
      onSubmit={handleSubmit}
      onClose={onClose}
      isSubmitting={isPending}
    />
  );
}
