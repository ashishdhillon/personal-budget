import { describe, expect, it } from "vitest";

import {
  settingsInForceBefore,
  settingsInForceOn,
  withPriorSettings,
} from "@/lib/settings-history";

// "c" from Mar 8, "b" from Mar 5 until then, "a" before Mar 5. The keys are
// stored out of order, as a database map may return them.
const prior = { "2026-03-08": "b", "2026-03-05": "a" };

describe("settingsInForceOn", () => {
  it("uses the current settings with no history", () => {
    expect(settingsInForceOn("c", undefined, "2026-03-01")).toBe("c");
  });

  it("uses the entry of the first change after the day", () => {
    expect(settingsInForceOn("c", prior, "2026-03-01")).toBe("a");
  });

  it("applies a change from its own day", () => {
    expect(settingsInForceOn("c", prior, "2026-03-05")).toBe("b");
  });

  it("uses the current settings from the latest change on", () => {
    expect(settingsInForceOn("c", prior, "2026-03-08")).toBe("c");
  });
});

describe("settingsInForceBefore", () => {
  it("leaves out a change on the day itself", () => {
    expect(settingsInForceBefore("c", prior, "2026-03-05")).toBe("a");
  });

  it("uses the current settings after the latest change", () => {
    expect(settingsInForceBefore("c", prior, "2026-03-09")).toBe("c");
  });
});

describe("withPriorSettings", () => {
  it("starts a history", () => {
    expect(withPriorSettings(undefined, "a", "2026-03-05")).toEqual({
      "2026-03-05": "a",
    });
  });

  it("keeps the entry from the day's first change", () => {
    expect(withPriorSettings(prior, "z", "2026-03-08")).toEqual(prior);
  });

  it("adds a later day's entry", () => {
    expect(withPriorSettings(prior, "c", "2026-03-12")).toEqual({
      ...prior,
      "2026-03-12": "c",
    });
  });
});
