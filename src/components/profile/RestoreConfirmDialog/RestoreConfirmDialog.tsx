"use client";

import { useState } from "react";

import { RESTORE_CONFIRM_COPY } from "@/components/profile/RestoreConfirmDialog/RestoreConfirmDialog.copy";
import {
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogDescription,
  AlertDialogPopup,
  AlertDialogPortal,
  AlertDialogRoot,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";

export interface RestoreConfirmDialogProps {
  /** The chosen file's export time, formatted; the dialog is open when set. */
  exportedAt: string | undefined;
  onCancel: () => void;
  onConfirm: () => void;
  /** Downloads the current data and resolves to the downloaded file's name. */
  onExport: () => Promise<string>;
}

type ExportState =
  | { kind: "idle" }
  | { kind: "exporting" }
  | { kind: "exported"; filename: string }
  | { kind: "failed" };

/**
 * Asks the user to confirm replacing all their data with an export file,
 * offering to export the current data first. While that export runs, the
 * dialog won't confirm, so the backup is always of the data being replaced.
 */
export function RestoreConfirmDialog({
  exportedAt,
  onCancel,
  onConfirm,
  onExport,
}: RestoreConfirmDialogProps) {
  const [exportState, setExportState] = useState<ExportState>({
    kind: "idle",
  });
  const isExporting = exportState.kind === "exporting";

  async function handleExport() {
    setExportState({ kind: "exporting" });
    try {
      setExportState({ kind: "exported", filename: await onExport() });
    } catch {
      setExportState({ kind: "failed" });
    }
  }

  return (
    <AlertDialogRoot
      open={exportedAt !== undefined}
      onOpenChange={(open) => {
        if (!open && !isExporting) {
          setExportState({ kind: "idle" });
          onCancel();
        }
      }}
    >
      <AlertDialogPortal>
        <AlertDialogBackdrop />
        <AlertDialogPopup>
          <AlertDialogTitle>{RESTORE_CONFIRM_COPY.title}</AlertDialogTitle>
          <AlertDialogDescription>
            {RESTORE_CONFIRM_COPY.description(exportedAt ?? "")}
          </AlertDialogDescription>
          <AlertDialogDescription>
            {RESTORE_CONFIRM_COPY.exportHint}
          </AlertDialogDescription>
          {exportState.kind === "exported" && (
            <p role="status" className="mt-2 text-sm text-muted-foreground">
              {RESTORE_CONFIRM_COPY.exported(exportState.filename)}
            </p>
          )}
          {exportState.kind === "failed" && (
            <p role="alert" className="mt-2 text-sm text-destructive">
              {RESTORE_CONFIRM_COPY.exportError}
            </p>
          )}
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialogClose disabled={isExporting}>
              {RESTORE_CONFIRM_COPY.cancelButton}
            </AlertDialogClose>
            <Button
              type="button"
              variant="outline"
              disabled={isExporting}
              onClick={() => void handleExport()}
            >
              {isExporting
                ? RESTORE_CONFIRM_COPY.exporting
                : RESTORE_CONFIRM_COPY.exportFirstButton}
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={isExporting}
              onClick={() => {
                setExportState({ kind: "idle" });
                onConfirm();
              }}
            >
              {RESTORE_CONFIRM_COPY.confirmButton}
            </Button>
          </div>
        </AlertDialogPopup>
      </AlertDialogPortal>
    </AlertDialogRoot>
  );
}
