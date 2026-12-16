import type {
  Draft,
  InputDraftSnapshot,
  SaveStatus,
} from "@/lib/reconciliation/input-drafts";
import type {
  InputFieldKey,
  InputValues,
} from "@/lib/reconciliation/input-fields";

/**
 * What the month's status announces: a save under way, else that its edits
 * are saved. A failure is left to its toast (`saveFailures`), so it is not
 * announced twice.
 */
export function saveStatus(
  snapshot: InputDraftSnapshot,
  month: string,
): SaveStatus {
  const drafts = Object.values(snapshot.drafts[month] ?? {});
  if (drafts.some((d) => d.status === "pending" || d.status === "saving")) {
    return "saving";
  }
  if (drafts.some((d) => d.status === "failed")) return "idle";
  return snapshot.savedMonths.has(month) ? "saved" : "idle";
}

/**
 * Each month with edits that couldn't be stored, the month shown or not, with
 * those edits' numbers: a new failure changes them, so it shows again.
 */
export function saveFailures(
  snapshot: InputDraftSnapshot,
): Record<string, number[]> {
  return Object.fromEntries(
    Object.entries(snapshot.drafts)
      .map(([month, drafts]): [string, number[]] => [
        month,
        Object.values(drafts)
          .filter((d) => d.status === "failed")
          .map((d) => d.edit),
      ])
      .filter(([, edits]) => edits.length > 0),
  );
}

/**
 * How one field's latest edit is saving, for the mark beside it: `pending`
 * while it waits to be sent (typing has not paused, or the month's last save
 * is still out), `saving` once sent. `edit` tells one edit's mark from the
 * next.
 */
export interface FieldSave {
  edit: number;
  state: "failed" | "pending" | "saved" | "saving";
}

/** Where a field's draft stands, for its mark. */
function draftSaveState(draft: Draft): FieldSave["state"] {
  switch (draft.status) {
    case "failed":
      return "failed";
    case "pending":
      return "pending";
    case "saving":
      return "saving";
    case "stored":
      return "saved";
  }
}

/**
 * The month's fields with an edit waiting, saving, refused, or just saved, by
 * field.
 * An edit counts as saved once it is stored, and stays so for a moment after
 * the stored inputs catch up with it.
 */
export function fieldSaves(
  snapshot: InputDraftSnapshot,
  month: string,
): Record<InputFieldKey, FieldSave> {
  const justSaved = Object.entries(snapshot.justSaved[month] ?? {}).map(
    ([key, edit]): [InputFieldKey, FieldSave] => [
      key,
      { edit, state: "saved" },
    ],
  );
  const drafts = Object.entries(snapshot.drafts[month] ?? {}).map(
    ([key, draft]): [InputFieldKey, FieldSave] => [
      key,
      { edit: draft.edit, state: draftSaveState(draft) },
    ],
  );
  return Object.fromEntries([...justSaved, ...drafts]);
}

/** The month's edits by field, for laying over its stored inputs. */
export function draftValues(
  snapshot: InputDraftSnapshot,
  month: string,
): InputValues {
  return Object.fromEntries(
    Object.entries(snapshot.drafts[month] ?? {}).map(([key, draft]) => [
      key,
      draft.value,
    ]),
  );
}
