"use client";

import { type ChangeEvent, useRef, useState } from "react";

import { RestoreConfirmDialog } from "@/components/profile/RestoreConfirmDialog";
import { RESTORE_DATA_COPY } from "@/components/profile/RestoreDataSection/RestoreDataSection.copy";
import { Button } from "@/components/ui/button";
import {
  isExportableAfterRestore,
  MAX_DATA_EXPORT_BYTES,
} from "@/lib/data-export/format";
import {
  parseDataExportText,
  type UnstorableValue,
} from "@/lib/data-export/parse";
import {
  DataRestoreError,
  type DataRestoreFailure,
} from "@/lib/data-export/restore-error";
import { dateTimeFormatter, parseIsoTimestamp } from "@/lib/dates";

export interface RestoreDataSectionProps {
  /**
   * Downloads the current data, offered before it is replaced; resolves to
   * the downloaded file's name.
   */
  onExport: () => Promise<string>;
  /**
   * Replaces all of the user's data with the export file's text; rejects with
   * a `DataRestoreError` saying why when it is refused.
   */
  onRestore: (fileText: string) => Promise<void>;
}

interface ChosenFile {
  text: string;
  exportedAt: string;
}

type RestoreState =
  | { kind: "idle" }
  | { kind: "restoring" }
  | { kind: "restored"; exportedAt: string }
  | { kind: "failed"; failure: DataRestoreFailure; at?: UnstorableValue };

function formatExportedAt(exportedAt: string): string {
  return dateTimeFormatter.format(parseIsoTimestamp(exportedAt));
}

/**
 * Restores the user's data from an export file: the file is checked in the
 * browser first, then the user confirms replacing everything before it is
 * sent. The server checks the file again before writing.
 */
export function RestoreDataSection({
  onExport,
  onRestore,
}: RestoreDataSectionProps) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [chosen, setChosen] = useState<ChosenFile | undefined>(undefined);
  const [state, setState] = useState<RestoreState>({ kind: "idle" });

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clear the input so choosing the same file again fires a change.
    event.target.value = "";
    if (!file) {
      return;
    }
    if (file.size > MAX_DATA_EXPORT_BYTES) {
      setState({ kind: "failed", failure: "too-large" });
      return;
    }
    let text: string;
    try {
      text = await file.text();
    } catch {
      setState({ kind: "failed", failure: "failed" });
      return;
    }
    const parsed = parseDataExportText(text);
    if (!parsed.ok) {
      setState({
        kind: "failed",
        failure: parsed.problem,
        // Where an unstorable value is, so a hand-edited file can be fixed.
        at: parsed.problem === "unstorable" ? parsed.unstorable : undefined,
      });
      return;
    }
    if (!isExportableAfterRestore(parsed.value)) {
      setState({ kind: "failed", failure: "too-large" });
      return;
    }
    setState({ kind: "idle" });
    setChosen({ text, exportedAt: parsed.value.exportedAt });
  }

  async function handleConfirm(file: ChosenFile) {
    setChosen(undefined);
    setState({ kind: "restoring" });
    try {
      await onRestore(file.text);
      setState({ kind: "restored", exportedAt: file.exportedAt });
    } catch (error) {
      setState(
        error instanceof DataRestoreError
          ? { kind: "failed", failure: error.failure, at: error.unstorable }
          : { kind: "failed", failure: "failed" },
      );
    }
  }

  return (
    <div className="flex flex-col gap-3 border-t pt-4">
      <p className="text-sm text-muted-foreground">
        {RESTORE_DATA_COPY.description}
      </p>
      <input
        ref={fileInput}
        type="file"
        accept="application/json,.json"
        className="hidden"
        aria-hidden="true"
        tabIndex={-1}
        onChange={(event) => void handleFileChange(event)}
      />
      <div>
        <Button
          type="button"
          variant="outline"
          disabled={state.kind === "restoring"}
          onClick={() => fileInput.current?.click()}
        >
          {state.kind === "restoring"
            ? RESTORE_DATA_COPY.restoring
            : RESTORE_DATA_COPY.chooseFileButton}
        </Button>
      </div>
      {state.kind === "restored" && (
        <p role="status" className="text-sm text-muted-foreground">
          {RESTORE_DATA_COPY.restored(formatExportedAt(state.exportedAt))}
        </p>
      )}
      {state.kind === "failed" && (
        <div role="alert" className="flex flex-col gap-1 text-sm">
          <p className="text-destructive">
            {RESTORE_DATA_COPY.failure[state.failure]}
          </p>
          {state.at !== undefined && (
            <p className="text-xs text-muted-foreground">
              {RESTORE_DATA_COPY.unstorable[state.at.reason](
                state.at.path.join("/"),
              )}
            </p>
          )}
        </div>
      )}
      <RestoreConfirmDialog
        exportedAt={
          chosen === undefined ? undefined : formatExportedAt(chosen.exportedAt)
        }
        onCancel={() => {
          setChosen(undefined);
        }}
        onConfirm={() => {
          if (chosen !== undefined) void handleConfirm(chosen);
        }}
        onExport={onExport}
      />
    </div>
  );
}
