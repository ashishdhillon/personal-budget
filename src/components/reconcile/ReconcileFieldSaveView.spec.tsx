import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconcileFieldSaveView } from "@/components/reconcile/ReconcileFieldSaveView";
import { RECONCILE_FIELD_SAVE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileFieldSaveView.copy";

afterEach(cleanup);

const ID = "checking-save";
const LABEL = "Checking";

function mark() {
  const element = document.getElementById(ID);
  if (element === null) throw new Error("mark not rendered");
  return element;
}

describe("ReconcileFieldSaveView", () => {
  it("shows a pulsing ring labelled as not saved yet while waiting", () => {
    render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "pending" }}
      />,
    );
    const ring = screen.getByRole("img", { name: COPY.pending });
    expect(ring.innerHTML).toContain("animate-save-pulse");
  });

  it("shows a chasing ring labelled as saving", () => {
    render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "saving" }}
      />,
    );
    const ring = screen.getByRole("img", { name: COPY.saving });
    expect(ring.innerHTML).toContain("animate-save-chase");
  });

  it("keeps the same ring from waiting to saving, so nothing jumps", () => {
    const { rerender } = render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "pending" }}
      />,
    );
    const waiting = screen.getByRole("img", { name: COPY.pending });
    rerender(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "saving" }}
      />,
    );
    expect(screen.getByRole("img", { name: COPY.saving })).toBe(waiting);
  });

  it("says the edit was saved", () => {
    render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "saved" }}
      />,
    );
    expect(mark().textContent).toBe(COPY.saved);
  });

  it("says a failed edit was not saved", () => {
    render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "failed" }}
      />,
    );
    expect(mark().textContent).toBe(COPY.failed);
  });

  it("retries a failed edit from a button naming its field", () => {
    const onRetry = vi.fn();
    render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        onRetry={onRetry}
        save={{ edit: 1, state: "failed" }}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: COPY.retry(LABEL) }));
    expect(onRetry).toHaveBeenCalledOnce();
  });

  it("is empty with no edit", () => {
    render(<ReconcileFieldSaveView id={ID} label={LABEL} />);
    expect(mark().childElementCount).toBe(0);
  });

  it("is not a live region, so the status makes the one announcement", () => {
    render(
      <ReconcileFieldSaveView
        id={ID}
        label={LABEL}
        save={{ edit: 1, state: "saved" }}
      />,
    );
    expect(mark().closest("[role=status],[aria-live]")).toBeNull();
  });
});
