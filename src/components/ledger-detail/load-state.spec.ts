import { describe, expect, it } from "vitest";

import { toLoadState } from "@/components/ledger-detail/load-state";

describe("toLoadState", () => {
  it("is ready when neither loading nor failed", () => {
    expect(toLoadState(false, false)).toBe("ready");
  });

  it("is loading while loading", () => {
    expect(toLoadState(true, false)).toBe("loading");
  });

  it("is an error when failed", () => {
    expect(toLoadState(false, true)).toBe("error");
  });

  it("is an error when failed while loading again", () => {
    expect(toLoadState(true, true)).toBe("error");
  });
});
