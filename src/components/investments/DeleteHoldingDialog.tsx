"use client";

import { useState } from "react";

import { DELETE_HOLDING_DIALOG_COPY } from "@/components/investments/DeleteHoldingDialog.copy";
import { DeleteHoldingDialogView } from "@/components/investments/DeleteHoldingDialogView";

export interface DeleteHoldingDialogProps {
  holdingName: string;
  onClose: () => void;
  onConfirm: () => Promise<unknown>;
}

/** Confirms deleting a holding. Mount it to open it. */
export function DeleteHoldingDialog({
  holdingName,
  onClose,
  onConfirm,
}: DeleteHoldingDialogProps) {
  const [deleteError, setDeleteError] = useState<string | undefined>(undefined);
  const [isDeleting, setIsDeleting] = useState(false);

  async function handleConfirm() {
    setDeleteError(undefined);
    setIsDeleting(true);
    try {
      await onConfirm();
      onClose();
    } catch {
      setDeleteError(DELETE_HOLDING_DIALOG_COPY.deleteError);
    } finally {
      setIsDeleting(false);
    }
  }

  return (
    <DeleteHoldingDialogView
      deleteError={deleteError}
      holdingName={holdingName}
      isDeleting={isDeleting}
      onClose={() => {
        if (!isDeleting) onClose();
      }}
      onConfirm={() => void handleConfirm()}
    />
  );
}
