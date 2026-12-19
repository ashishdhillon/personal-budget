import type {
  DataExportProblem,
  UnstorableValue,
} from "@/lib/data-export/parse";

/** Why a restore was refused or failed. */
export type DataRestoreFailure =
  DataExportProblem | "failed" | "signed-out" | "too-large";

export class DataRestoreError extends Error {
  /**
   * `unstorable` says where an unstorable value is when the server found one,
   * so a file the browser let through can still be fixed.
   */
  constructor(
    readonly failure: DataRestoreFailure,
    readonly unstorable?: UnstorableValue,
  ) {
    super(`Restore failed: ${failure}`);
    this.name = "DataRestoreError";
  }
}
