import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useLayoutEffect, useRef } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { ReconcileSavedElsewhereView } from "@/components/reconcile/ReconcileSavedElsewhereView";
import { RECONCILE_SAVED_ELSEWHERE_VIEW_COPY as COPY } from "@/components/reconcile/ReconcileSavedElsewhereView.copy";
import { dateTimeFormatter } from "@/lib/formatters";

afterEach(cleanup);

describe("ReconcileSavedElsewhereView", () => {
  it("shows when the other copy was saved", () => {
    const savedAt = new Date("2026-11-30T18:00:00.000Z");
    render(
      <ReconcileSavedElsewhereView
        changes={[]}
        onKeepEdits={vi.fn()}
        onUseSaved={vi.fn()}
        savedAt={savedAt}
      />,
    );
    expect(
      screen.getByText(COPY.savedAt(dateTimeFormatter.format(savedAt))),
    ).toBeDefined();
  });

  it("keeps the user's changes", () => {
    const onKeepEdits = vi.fn();
    render(
      <ReconcileSavedElsewhereView
        changes={[]}
        onKeepEdits={onKeepEdits}
        onUseSaved={vi.fn()}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: COPY.actionKeepEdits }));
    expect(onKeepEdits).toHaveBeenCalledTimes(1);
  });

  it("switches to the saved values", () => {
    const onUseSaved = vi.fn();
    render(
      <ReconcileSavedElsewhereView
        changes={[]}
        onKeepEdits={vi.fn()}
        onUseSaved={onUseSaved}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: COPY.actionUseSaved }));
    expect(onUseSaved).toHaveBeenCalledTimes(1);
  });

  it.each([
    ["both amounts", 5500, 6300, "$5,500.00", "$6,300.00"],
    ["a value cleared here", undefined, 6300, COPY.blank, "$6,300.00"],
    ["a value blank there", 5500, undefined, "$5,500.00", COPY.blank],
  ])("lists a change with %s", (_name, entered, saved, here, there) => {
    render(
      <ReconcileSavedElsewhereView
        changes={[{ entered, id: "a1", label: "Checking", saved }]}
        onKeepEdits={vi.fn()}
        onUseSaved={vi.fn()}
      />,
    );
    expect(screen.getByRole("listitem").textContent).toBe(
      COPY.valueChange("Checking", here, there),
    );
  });

  it.each([
    ["the month was saved elsewhere", false, COPY.heading],
    ["a save couldn't be confirmed", true, COPY.headingUnconfirmed],
  ])("says when %s", (_name, saveUnconfirmed, heading) => {
    render(
      <ReconcileSavedElsewhereView
        changes={[]}
        onKeepEdits={vi.fn()}
        onUseSaved={vi.fn()}
        saveUnconfirmed={saveUnconfirmed}
      />,
    );
    expect(screen.getByText(heading)).toBeDefined();
  });

  it.each([
    ["the user's changes", false, COPY.actionKeepEdits],
    ["every value here", true, COPY.actionKeepValues],
  ])("offers to keep %s", (_name, saveUnconfirmed, label) => {
    render(
      <ReconcileSavedElsewhereView
        changes={[]}
        onKeepEdits={vi.fn()}
        onUseSaved={vi.fn()}
        saveUnconfirmed={saveUnconfirmed}
      />,
    );
    expect(
      screen.getAllByRole("button").map((button) => button.textContent),
    ).toEqual([label, COPY.actionUseSaved]);
  });

  describe("focus", () => {
    const page = (asking: boolean) => (
      <>
        <input aria-label="Checking" />
        {asking && (
          <ReconcileSavedElsewhereView
            changes={[]}
            onKeepEdits={vi.fn()}
            onUseSaved={vi.fn()}
          />
        )}
      </>
    );

    it("moves from an input to the question", () => {
      const { rerender } = render(page(false));
      screen.getByLabelText("Checking").focus();
      rerender(page(true));
      expect(document.activeElement).toBe(screen.getByRole("alert"));
    });

    it.each(["alertdialog", "dialog"])("stays in an open %s", (role) => {
      const dialogPage = (asking: boolean) => (
        <>
          <div role={role}>
            <input aria-label="Name" />
          </div>
          {page(asking)}
        </>
      );
      const { rerender } = render(dialogPage(false));
      screen.getByLabelText("Name").focus();
      rerender(dialogPage(true));
      expect(document.activeElement).toBe(screen.getByLabelText("Name"));
    });

    it("goes back to an input that was locked meanwhile", () => {
      // Stands in for a browser, which drops a locked input's focus. The test
      // DOM doesn't, and ignores blur() on a disabled input.
      interface LockingPageProps {
        asking: boolean;
      }

      function LockingPage({ asking }: LockingPageProps) {
        const inputRef = useRef<HTMLInputElement>(null);
        useLayoutEffect(() => {
          if (asking) inputRef.current?.blur();
        }, [asking]);
        return (
          <>
            <input ref={inputRef} aria-label="Savings" />
            {page(asking)}
          </>
        );
      }
      const { rerender } = render(<LockingPage asking={false} />);
      screen.getByLabelText("Savings").focus();
      rerender(<LockingPage asking />);
      rerender(<LockingPage asking={false} />);
      expect(document.activeElement).toBe(screen.getByLabelText("Savings"));
    });

    it("goes back to the input afterwards", () => {
      const { rerender } = render(page(false));
      screen.getByLabelText("Checking").focus();
      rerender(page(true));
      rerender(page(false));
      expect(document.activeElement).toBe(screen.getByLabelText("Checking"));
    });
  });
});
