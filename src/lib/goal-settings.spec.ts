import { describe, expect, it } from "vitest";

import { goalSettingsOn, withSettingsRecorded } from "@/lib/goal-settings";

const goal = {
  priority: 1,
  targetAmount: 900,
  priorSettings: {
    "2026-02-01": { priority: 3, targetAmount: 500 },
    "2026-03-01": { priority: 2, targetAmount: 700 },
  },
};

describe("goalSettingsOn", () => {
  it("uses the settings from before the first change for days before it", () => {
    expect(goalSettingsOn(goal, "2026-01-15")).toEqual({
      priority: 3,
      targetAmount: 500,
    });
  });

  it("uses a change's settings from the day it took effect", () => {
    expect(goalSettingsOn(goal, "2026-02-01")).toEqual({
      priority: 2,
      targetAmount: 700,
    });
  });

  it("uses the current settings from the last change on", () => {
    expect(goalSettingsOn(goal, "2026-03-01")).toEqual({
      priority: 1,
      targetAmount: 900,
    });
  });

  it("uses the current settings on every day for a goal never changed", () => {
    expect(
      goalSettingsOn({ priority: 4, targetAmount: 250 }, "2020-01-01"),
    ).toEqual({ priority: 4, targetAmount: 250 });
  });
});

describe("withSettingsRecorded", () => {
  const before = { priority: 1, targetAmount: 900 };

  it("keeps the replaced settings under the day of the change", () => {
    expect(
      withSettingsRecorded(before, { ...before, priority: 2 }, "2026-04-01")
        .priorSettings,
    ).toEqual({ "2026-04-01": { priority: 1, targetAmount: 900 } });
  });

  it("records nothing when the settings are unchanged", () => {
    expect(
      withSettingsRecorded(before, { ...before }, "2026-04-01").priorSettings,
    ).toBeUndefined();
  });

  it("records nothing for a goal that is new", () => {
    expect(
      withSettingsRecorded(undefined, before, "2026-04-01").priorSettings,
    ).toBeUndefined();
  });

  it("keeps the settings from before a day's first change", () => {
    const once = withSettingsRecorded(
      before,
      { ...before, priority: 2 },
      "2026-04-01",
    );
    expect(
      withSettingsRecorded(once, { ...once, targetAmount: 100 }, "2026-04-01")
        .priorSettings,
    ).toEqual({ "2026-04-01": { priority: 1, targetAmount: 900 } });
  });
});

describe("withSettingsRecorded — two changes on one day", () => {
  it("keeps the settings from before the first for earlier days", () => {
    const original = { priority: 3, targetAmount: 900 };
    const closedUp = withSettingsRecorded(
      original,
      { ...original, priority: 2 },
      "2026-02-01",
    );
    const reordered = withSettingsRecorded(
      closedUp,
      { ...closedUp, priority: 1 },
      "2026-02-01",
    );
    expect(goalSettingsOn(reordered, "2026-01-31")).toEqual(original);
  });
});
