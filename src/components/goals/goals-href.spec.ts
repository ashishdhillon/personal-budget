import { describe, expect, it } from "vitest";

import { GOALS_LEDGER_PARAM, goalsHref } from "@/components/goals/goals-href";

describe("goalsHref", () => {
  it("links to every goal without a ledger", () => {
    expect(goalsHref()).toBe("/goals");
  });

  it("puts the ledger in the parameter the Goals page reads", () => {
    const url = new URL(goalsHref("rainy day/2"), "https://example.test");
    expect(url.searchParams.get(GOALS_LEDGER_PARAM)).toBe("rainy day/2");
  });
});
