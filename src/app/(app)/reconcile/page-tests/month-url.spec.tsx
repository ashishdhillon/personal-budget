import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  reconciliationState,
  renderPage,
  storedState,
} from "@/app/(app)/reconcile/page-tests/fixtures";
import { RECONCILE_MONTH_PICKER_VIEW_COPY } from "@/components/reconcile/ReconcileMonthPickerView.copy";

vi.mock("@/hooks/use-auth", () => ({
  useAuth: () => ({ loading: false, user: { uid: "uid-1" } }),
}));
vi.mock("@/hooks/use-reconciliation", () => ({
  useReconciliation: () => reconciliationState(false),
}));
vi.mock("@/hooks/use-stored-reconciliation", () => ({
  useStoredReconciliation: () => storedState(null),
}));

const openMonth = () =>
  screen.getByRole("status", {
    name: RECONCILE_MONTH_PICKER_VIEW_COPY.monthLabel,
  }).textContent;

beforeEach(() => {
  renderPage("2026-03");
});
afterEach(cleanup);

describe("ReconcilePage — month in the URL", () => {
  it("opens the month in the URL", () => {
    expect(openMonth()).toBe("2026-03");
  });

  it("follows the month picker", async () => {
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", {
          name: RECONCILE_MONTH_PICKER_VIEW_COPY.previousMonth,
        }),
      );
      await Promise.resolve();
    });
    expect([openMonth(), window.location.pathname]).toEqual([
      "2026-02",
      "/reconcile/2026/02",
    ]);
  });
});
