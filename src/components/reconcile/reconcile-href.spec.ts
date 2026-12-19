import { describe, expect, it } from "vitest";

import {
  reconcileHref,
  reconcileMonthInPath,
} from "@/components/reconcile/reconcile-href";

describe("reconcileHref", () => {
  it("puts the year and month in the path", () => {
    expect(reconcileHref("2026-09")).toBe("/reconcile/2026/09");
  });
});

describe("reconcileMonthInPath", () => {
  it("reads the month from the path", () => {
    expect(reconcileMonthInPath("/reconcile/2026/09")).toBe("2026-09");
  });

  it.each([
    ["no month", "/reconcile"],
    ["only a year", "/reconcile/2026"],
    ["a month that isn't real", "/reconcile/2026/13"],
    ["a month of one digit", "/reconcile/2026/9"],
    ["text", "/reconcile/last/month"],
    ["more after the month", "/reconcile/2026/09/01"],
    ["another page", "/expenses/2026/09"],
  ])("finds no month in a path with %s", (_name, pathname) => {
    expect(reconcileMonthInPath(pathname)).toBeUndefined();
  });
});
