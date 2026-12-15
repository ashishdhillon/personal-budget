import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { dateTimeFormatter } from "@/lib/formatters";

import { ReconcileSaveBarView } from "./ReconcileSaveBarView";
import { RECONCILE_SAVE_BAR_VIEW_COPY as COPY } from "./ReconcileSaveBarView.copy";

afterEach(cleanup);

function saveButton() {
  return screen.getByRole("button", { name: COPY.save });
}

describe("ReconcileSaveBarView", () => {
  it("shows the month was never saved", () => {
    render(<ReconcileSaveBarView isComplete onSave={vi.fn()} />);
    expect(screen.getByRole("status").textContent).toBe(COPY.notSaved);
  });

  it("shows when the month was saved", () => {
    render(
      <ReconcileSaveBarView
        isComplete
        onSave={vi.fn()}
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe(
      COPY.saved(
        dateTimeFormatter.format(new Date("2026-11-30T18:00:00.000Z")),
      ),
    );
  });

  it("shows unsaved changes over the save time", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        isComplete
        onSave={vi.fn()}
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe(COPY.unsavedChanges);
  });

  it("offers a save when the result can be updated", () => {
    render(
      <ReconcileSaveBarView
        canUpdateResult
        isComplete
        onSave={vi.fn()}
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect(saveButton().hasAttribute("disabled")).toBe(false);
  });

  it("doesn't call an updatable result an unsaved change", () => {
    render(
      <ReconcileSaveBarView
        canUpdateResult
        isComplete
        onSave={vi.fn()}
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe(
      COPY.saved(
        dateTimeFormatter.format(new Date("2026-11-30T18:00:00.000Z")),
      ),
    );
  });

  it("shows that a save is in progress", () => {
    render(
      <ReconcileSaveBarView hasUnsavedChanges isSaving onSave={vi.fn()} />,
    );
    expect(screen.getByRole("status").textContent).toBe(COPY.saving);
  });

  it("calls onSave when Save is clicked", () => {
    const onSave = vi.fn();
    render(<ReconcileSaveBarView hasUnsavedChanges onSave={onSave} />);
    fireEvent.click(saveButton());
    expect(onSave).toHaveBeenCalledTimes(1);
  });

  it("disables Save while saving", () => {
    render(
      <ReconcileSaveBarView hasUnsavedChanges isSaving onSave={vi.fn()} />,
    );
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it("disables Save when nothing changed since the last save", () => {
    render(
      <ReconcileSaveBarView
        onSave={vi.fn()}
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it("enables Save when there are unsaved changes", () => {
    render(<ReconcileSaveBarView hasUnsavedChanges onSave={vi.fn()} />);
    expect((saveButton() as HTMLButtonElement).disabled).toBe(false);
  });

  it("explains that a result can now be stored for a month saved without one", () => {
    render(
      <ReconcileSaveBarView
        isComplete
        onSave={vi.fn()}
        resultNowAvailable
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect(screen.getByRole("status").textContent).toBe(
      COPY.resultNowAvailable,
    );
  });

  it("enables Save when a result can now be stored", () => {
    render(
      <ReconcileSaveBarView
        isComplete
        onSave={vi.fn()}
        resultNowAvailable
        savedAt={new Date("2026-11-30T18:00:00.000Z")}
      />,
    );
    expect((saveButton() as HTMLButtonElement).disabled).toBe(false);
  });

  it("disables Save for a never-saved month with nothing entered", () => {
    render(<ReconcileSaveBarView onSave={vi.fn()} />);
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it("notes the result is not saved while entries are incomplete", () => {
    render(<ReconcileSaveBarView onSave={vi.fn()} />);
    expect(screen.getByText(COPY.incompleteNote)).toBeDefined();
  });

  it("hides the incomplete note when every value is entered", () => {
    render(<ReconcileSaveBarView isComplete onSave={vi.fn()} />);
    expect(screen.queryByText(COPY.incompleteNote)).toBeNull();
  });

  it("explains that nothing was saved over a newer copy", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        onSave={vi.fn()}
        saveConflicted
      />,
    );
    expect(screen.getByRole("alert").textContent).toBe(COPY.saveConflict);
  });

  it("holds back Save until the user picks which values to keep", () => {
    render(
      <ReconcileSaveBarView hasUnsavedChanges onSave={vi.fn()} mustChoose />,
    );
    expect((saveButton() as HTMLButtonElement).disabled).toBe(true);
  });

  it("shows a save error", () => {
    render(
      <ReconcileSaveBarView hasUnsavedChanges onSave={vi.fn()} saveFailed />,
    );
    expect(screen.getByRole("alert").textContent).toBe(COPY.saveError);
  });

  it("drops a save error once there is nothing to save", () => {
    render(<ReconcileSaveBarView onSave={vi.fn()} saveFailed />);
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("ReconcileSaveBarView — saving would remove the saved result", () => {
  it("warns before the save", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        onSave={vi.fn()}
        removesResult
        savedAt={new Date("2026-10-31T18:00:00.000Z")}
      />,
    );
    expect(screen.getByText(COPY.removesResult)).toBeDefined();
  });

  it("shows the warning in place of the incomplete note", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        onSave={vi.fn()}
        removesResult
        savedAt={new Date("2026-10-31T18:00:00.000Z")}
      />,
    );
    expect(screen.queryByText(COPY.incompleteNote)).toBeNull();
  });

  it("still lets the month be saved", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        onSave={vi.fn()}
        removesResult
        savedAt={new Date("2026-10-31T18:00:00.000Z")}
      />,
    );
    expect(saveButton().hasAttribute("disabled")).toBe(false);
  });
});

describe("ReconcileSaveBarView — the removed-result warning while saving", () => {
  it("hides the warning once the save starts", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        isSaving
        onSave={vi.fn()}
        removesResult
      />,
    );
    expect(screen.queryByText(COPY.removesResult)).toBeNull();
  });

  it("hides the warning while a copy must be chosen", () => {
    render(
      <ReconcileSaveBarView
        hasUnsavedChanges
        mustChoose
        onSave={vi.fn()}
        removesResult
      />,
    );
    expect(screen.queryByText(COPY.removesResult)).toBeNull();
  });
});
