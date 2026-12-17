import { describe, expect, it } from "vitest";

import {
  draftValues,
  fieldSaves,
  saveFailures,
  saveStatus,
} from "@/lib/reconciliation/input-draft-status";
import type {
  Draft,
  DraftState,
  InputDraftSnapshot,
  MonthDrafts,
} from "@/lib/reconciliation/input-drafts";

const MONTH = "2026-12";
const EARLIER = "2026-11";
const CHECKING = "accountBalances/checking";
const SAVINGS = "accountBalances/savings";

function makeDraft(
  value: number | undefined,
  state: DraftState = { status: "pending" },
): Draft {
  return { ...state, edit: 1, value };
}

function makeSnapshot(
  drafts: MonthDrafts,
  savedMonths: string[] = [],
  justSaved: InputDraftSnapshot["justSaved"] = {},
): InputDraftSnapshot {
  return {
    drafts,
    justSaved,
    refusedMonths: new Set(),
    savedMonths: new Set(savedMonths),
  };
}

describe("fieldSaves", () => {
  it.each([
    ["pending", "pending"],
    ["saving", "saving"],
    ["failed", "failed"],
  ] as const)("marks a %s edit as %s", (status, state) => {
    const snapshot = makeSnapshot({
      [MONTH]: { [CHECKING]: makeDraft(1500, { status }) },
    });
    expect(fieldSaves(snapshot, MONTH)).toEqual({
      [CHECKING]: { edit: 1, state },
    });
  });

  it("marks a stored edit as saved", () => {
    const snapshot = makeSnapshot({
      [MONTH]: {
        [CHECKING]: makeDraft(1500, { status: "stored", storedAt: new Date() }),
      },
    });
    expect(fieldSaves(snapshot, MONTH)[CHECKING]?.state).toBe("saved");
  });

  it("marks a field just caught up with as saved", () => {
    const snapshot = makeSnapshot({}, [MONTH], { [MONTH]: { [CHECKING]: 4 } });
    expect(fieldSaves(snapshot, MONTH)).toEqual({
      [CHECKING]: { edit: 4, state: "saved" },
    });
  });

  it("marks a field edited again after its save by its new edit", () => {
    const snapshot = makeSnapshot(
      { [MONTH]: { [CHECKING]: makeDraft(1600) } },
      [MONTH],
      { [MONTH]: { [CHECKING]: 4 } },
    );
    expect(fieldSaves(snapshot, MONTH)[CHECKING]?.state).toBe("pending");
  });

  it("leaves out other months' fields", () => {
    const snapshot = makeSnapshot({
      [EARLIER]: { [CHECKING]: makeDraft(1500, { status: "failed" }) },
    });
    expect(fieldSaves(snapshot, MONTH)).toEqual({});
  });
});

describe("saveStatus", () => {
  it("is idle with no edits and nothing saved", () => {
    expect(saveStatus(makeSnapshot({}), MONTH)).toBe("idle");
  });

  it("is saving while an edit waits", () => {
    const snapshot = makeSnapshot({ [MONTH]: { [CHECKING]: makeDraft(1500) } });
    expect(saveStatus(snapshot, MONTH)).toBe("saving");
  });

  it("is saving while an edit is being sent", () => {
    const snapshot = makeSnapshot({
      [MONTH]: { [CHECKING]: makeDraft(1500, { status: "saving" }) },
    });
    expect(saveStatus(snapshot, MONTH)).toBe("saving");
  });

  it("is saved once the month has had an edit stored", () => {
    expect(saveStatus(makeSnapshot({}, [MONTH]), MONTH)).toBe("saved");
  });

  it("is idle for a month with nothing saved here", () => {
    expect(saveStatus(makeSnapshot({}, [EARLIER]), MONTH)).toBe("idle");
  });

  it("is idle, not saved, while an edit of the month couldn't be stored", () => {
    const snapshot = makeSnapshot(
      { [MONTH]: { [CHECKING]: makeDraft(1500, { status: "failed" }) } },
      [MONTH],
    );
    expect(saveStatus(snapshot, MONTH)).toBe("idle");
  });

  it("is saving while another edit is sent despite a failed one", () => {
    const snapshot = makeSnapshot({
      [MONTH]: {
        [CHECKING]: makeDraft(1500, { status: "failed" }),
        [SAVINGS]: makeDraft(1500, { status: "saving" }),
      },
    });
    expect(saveStatus(snapshot, MONTH)).toBe("saving");
  });
});

describe("saveFailures", () => {
  it("gives each month's failed edits, the month shown or not", () => {
    const snapshot = makeSnapshot({
      [EARLIER]: { [CHECKING]: makeDraft(1500, { status: "failed" }) },
      [MONTH]: { [SAVINGS]: makeDraft(1500, { status: "saving" }) },
    });
    expect(saveFailures(snapshot)).toEqual({ [EARLIER]: [1] });
  });

  it("is empty with no failed edits", () => {
    const snapshot = makeSnapshot({ [MONTH]: { [CHECKING]: makeDraft(1500) } });
    expect(saveFailures(snapshot)).toEqual({});
  });
});

describe("draftValues", () => {
  it("gives the month's edits by field", () => {
    const snapshot = makeSnapshot({
      [MONTH]: {
        [CHECKING]: makeDraft(1500),
        [SAVINGS]: makeDraft(undefined),
      },
    });
    expect(draftValues(snapshot, MONTH)).toEqual({
      [CHECKING]: 1500,
      [SAVINGS]: undefined,
    });
  });

  it("leaves out other months' edits", () => {
    const snapshot = makeSnapshot({
      [EARLIER]: { [CHECKING]: makeDraft(1500) },
    });
    expect(draftValues(snapshot, MONTH)).toEqual({});
  });
});
