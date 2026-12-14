"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { CreateLedgerDialogContainer, LedgerList } from "@/components/ledgers";
import { useAuth } from "@/hooks/use-auth";
import { useDeleteLedger } from "@/hooks/use-delete-ledger";
import { useLedgers } from "@/hooks/use-ledgers";
import type { UpdateLedgerInput } from "@/lib/types";
import { updateLedger } from "@/services/ledgers";

export default function LedgersPage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const { ledgers, isLoading, error } = useLedgers(uid);
  const router = useRouter();
  const queryClient = useQueryClient();
  const { mutate: deleteLedger } = useDeleteLedger(uid);
  const [dialogOpen, setDialogOpen] = useState(false);

  const editMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateLedgerInput }) =>
      updateLedger(id, data),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ["ledgers", uid] });
    },
  });

  const handleEditLedger = (
    id: string,
    data: UpdateLedgerInput,
  ): Promise<void> => editMutation.mutateAsync({ id, data });

  if (authLoading || !user) {
    return null;
  }

  return (
    <div className="mx-auto w-full max-w-2xl px-4 py-8">
      <LedgerList
        ledgers={ledgers}
        hasError={error !== null && ledgers.length === 0}
        isLoading={isLoading}
        onNewLedger={() => {
          setDialogOpen(true);
        }}
        onEditLedger={handleEditLedger}
        onDeleteLedger={deleteLedger}
      />
      <CreateLedgerDialogContainer
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
        }}
        onCreated={(ledgerId) => {
          router.push(`/ledgers/${ledgerId}`);
        }}
      />
    </div>
  );
}
