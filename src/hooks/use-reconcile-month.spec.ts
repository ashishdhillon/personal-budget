import { cleanup, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useReconcileMonth } from "@/hooks/use-reconcile-month";

const nav = vi.hoisted(() => ({
  pathname: "",
  router: { replace: vi.fn() },
}));

vi.mock("next/navigation", () => ({
  usePathname: () => nav.pathname,
  useRouter: () => nav.router,
}));

beforeEach(() => {
  nav.pathname = "/reconcile";
  vi.useFakeTimers({ now: new Date(2026, 11, 18) });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
  nav.router.replace.mockReset();
});

describe("useReconcileMonth", () => {
  it.each([
    ["a past month", "/reconcile/2026/03", "2026-03"],
    ["the furthest month ahead", "/reconcile/2027/01", "2027-01"],
    ["the current month without one in the path", "/reconcile", "2026-12"],
    [
      "the current month for one too far ahead",
      "/reconcile/2027/02",
      "2026-12",
    ],
  ])("opens %s", (_name, pathname, expected) => {
    nav.pathname = pathname;
    const { result } = renderHook(useReconcileMonth);
    expect(result.current.month).toBe(expected);
  });

  it.each([
    ["a month too far ahead", "/reconcile/2027/02"],
    ["a month that isn't real", "/reconcile/2026/13"],
    ["only a year", "/reconcile/2026"],
  ])("goes to /reconcile from %s", (_name, pathname) => {
    nav.pathname = pathname;
    renderHook(useReconcileMonth);
    expect(nav.router.replace).toHaveBeenCalledExactlyOnceWith("/reconcile");
  });

  it.each([
    ["no month", "/reconcile"],
    ["a month it can open", "/reconcile/2026/03"],
  ])("stays on a path with %s", (_name, pathname) => {
    nav.pathname = pathname;
    renderHook(useReconcileMonth);
    expect(nav.router.replace).not.toHaveBeenCalled();
  });

  it("keeps the month it was opened in when the next one starts", () => {
    const { rerender, result } = renderHook(useReconcileMonth);
    vi.setSystemTime(new Date(2027, 0, 1));
    rerender();
    expect(result.current.month).toBe("2026-12");
  });

  it.each([
    ["another month", "/reconcile/2026/09", "2026-09"],
    ["no month", "/reconcile", "2026-12"],
  ])("follows Back to a path with %s", (_name, pathname, expected) => {
    nav.pathname = "/reconcile/2026/10";
    const { rerender, result } = renderHook(useReconcileMonth);
    nav.pathname = pathname;
    rerender();
    expect(result.current.month).toBe(expected);
  });

  it("adds a chosen month to the browser's history", () => {
    const pushState = vi.spyOn(window.history, "pushState");
    const { result } = renderHook(useReconcileMonth);
    result.current.setMonth("2026-10");
    expect(pushState).toHaveBeenCalledExactlyOnceWith(
      null,
      "",
      "/reconcile/2026/10",
    );
  });
});
