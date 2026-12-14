"use client";

import { useState } from "react";

import {
  DeleteHoldingDialog,
  HoldingDialog,
  InvestmentsView,
} from "@/components/investments";
import { POSTURE_CARD_COPY } from "@/components/investments/copy";
import { useAuth } from "@/hooks/use-auth";
import { useCreateInvestmentAccount } from "@/hooks/use-create-investment-account";
import { useDeleteInvestmentAccount } from "@/hooks/use-delete-investment-account";
import { useInvestmentsSummary } from "@/hooks/use-investments-summary";
import { useUpdateInvestmentAccount } from "@/hooks/use-update-investment-account";
import { useUpdateReconciliationPosture } from "@/hooks/use-update-reconciliation-posture";
import type {
  InvestmentAccount,
  Posture,
} from "@/lib/firebase/schema/investments";

export default function InvestmentsPage() {
  const { user, loading: authLoading } = useAuth();
  const uid = user?.uid ?? "";
  const {
    accounts,
    isLoading,
    ledgerFigures,
    loadFailed,
    posture,
    refreshFailed,
    summary,
  } = useInvestmentsSummary(uid);
  const { createOne } = useCreateInvestmentAccount(uid);
  const { updateOne } = useUpdateInvestmentAccount(uid);
  const { deleteOne } = useDeleteInvestmentAccount(uid);
  const { isSubmitting: isSavingPosture, setPosture } =
    useUpdateReconciliationPosture(uid);

  const [isAdding, setIsAdding] = useState(false);
  const [editing, setEditing] = useState<InvestmentAccount | undefined>(
    undefined,
  );
  const [deleting, setDeleting] = useState<InvestmentAccount | undefined>(
    undefined,
  );
  const [postureError, setPostureError] = useState<string | undefined>(
    undefined,
  );

  if (authLoading || !user) {
    return null;
  }

  async function handlePostureChange(next: Posture) {
    setPostureError(undefined);
    try {
      await setPosture(next);
    } catch {
      setPostureError(POSTURE_CARD_COPY.saveError);
    }
  }

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-8">
      <InvestmentsView
        accounts={accounts}
        isLoading={isLoading}
        isSavingPosture={isSavingPosture}
        ledgerFigures={ledgerFigures}
        loadFailed={loadFailed}
        onAddHolding={() => {
          setIsAdding(true);
        }}
        onDeleteHolding={setDeleting}
        onEditHolding={setEditing}
        onPostureChange={(next) => void handlePostureChange(next)}
        posture={posture}
        postureError={postureError}
        refreshFailed={refreshFailed}
        summary={summary}
      />

      {isAdding && (
        <HoldingDialog
          onClose={() => {
            setIsAdding(false);
          }}
          onSubmit={createOne}
        />
      )}

      {editing !== undefined && (
        <HoldingDialog
          holding={editing}
          onClose={() => {
            setEditing(undefined);
          }}
          // Writes every field: if another tab has deleted the holding, this
          // restores it whole, where a partial write would leave a record the
          // schema can't parse.
          onSubmit={(data) =>
            updateOne(editing.id, {
              ...data,
              currentPercent: editing.currentPercent,
            })
          }
        />
      )}

      {deleting !== undefined && (
        <DeleteHoldingDialog
          holdingName={deleting.name}
          onClose={() => {
            setDeleting(undefined);
          }}
          onConfirm={() => deleteOne(deleting.id)}
        />
      )}
    </div>
  );
}
