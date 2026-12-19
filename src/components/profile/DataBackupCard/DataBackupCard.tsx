"use client";

import { useState } from "react";

import { DATA_BACKUP_COPY } from "@/components/profile/DataBackupCard/DataBackupCard.copy";
import { RestoreDataSection } from "@/components/profile/RestoreDataSection";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { DataExportTooLargeError } from "@/lib/data-export/format";

export interface DataBackupCardProps {
  /**
   * Downloads the export and resolves to the downloaded file's name; rejects
   * when it could not be downloaded.
   */
  onExport: () => Promise<string>;
  /** Replaces all of the user's data with an export file's text. */
  onRestore: (fileText: string) => Promise<void>;
}

type ExportState =
  | { kind: "idle" }
  | { kind: "exporting" }
  | { kind: "exported"; filename: string }
  | { kind: "failed"; message: string };

/**
 * The profile page's card for the user's whole data: downloading a snapshot
 * of it, and restoring one.
 */
export function DataBackupCard({ onExport, onRestore }: DataBackupCardProps) {
  const [state, setState] = useState<ExportState>({ kind: "idle" });

  async function handleExport() {
    setState({ kind: "exporting" });
    try {
      setState({ kind: "exported", filename: await onExport() });
    } catch (error) {
      setState({
        kind: "failed",
        message:
          error instanceof DataExportTooLargeError
            ? DATA_BACKUP_COPY.exportTooLarge
            : DATA_BACKUP_COPY.exportError,
      });
    }
  }

  return (
    <Card className="flex flex-col gap-3 p-6">
      <h2 className="text-lg font-medium">{DATA_BACKUP_COPY.title}</h2>
      <p className="text-sm text-muted-foreground">
        {DATA_BACKUP_COPY.description}
      </p>
      <div>
        <Button
          type="button"
          variant="outline"
          disabled={state.kind === "exporting"}
          onClick={() => void handleExport()}
        >
          {state.kind === "exporting"
            ? DATA_BACKUP_COPY.exporting
            : DATA_BACKUP_COPY.exportButton}
        </Button>
      </div>
      {state.kind === "exported" && (
        <p role="status" className="text-sm text-muted-foreground">
          {DATA_BACKUP_COPY.exported(state.filename)}
        </p>
      )}
      {state.kind === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {state.message}
        </p>
      )}
      <RestoreDataSection onExport={onExport} onRestore={onRestore} />
    </Card>
  );
}
