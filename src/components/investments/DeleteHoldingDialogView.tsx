"use client";

import { DELETE_HOLDING_DIALOG_COPY } from "@/components/investments/DeleteHoldingDialog.copy";
import { Button } from "@/components/ui/button";
import {
  DialogBackdrop,
  DialogPopup,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from "@/components/ui/dialog";

export interface DeleteHoldingDialogViewProps {
  deleteError?: string;
  holdingName: string;
  isDeleting?: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export function DeleteHoldingDialogView({
  deleteError,
  holdingName,
  isDeleting = false,
  onClose,
  onConfirm,
}: DeleteHoldingDialogViewProps) {
  return (
    <DialogRoot
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogPortal>
        <DialogBackdrop />
        <DialogPopup>
          <DialogTitle>{DELETE_HOLDING_DIALOG_COPY.title}</DialogTitle>
          <p className="mt-3 text-sm text-muted-foreground">
            {DELETE_HOLDING_DIALOG_COPY.message(holdingName)}
          </p>

          {deleteError !== undefined && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {deleteError}
            </p>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={isDeleting}
              onClick={onClose}
            >
              {DELETE_HOLDING_DIALOG_COPY.cancelButton}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isDeleting}
              onClick={onConfirm}
            >
              {isDeleting
                ? DELETE_HOLDING_DIALOG_COPY.deletingButton
                : DELETE_HOLDING_DIALOG_COPY.confirmButton}
            </Button>
          </div>
        </DialogPopup>
      </DialogPortal>
    </DialogRoot>
  );
}
