import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import {
  RestoreConfirmDialog,
  type RestoreConfirmDialogProps,
} from "@/components/profile/RestoreConfirmDialog";
import { RESTORE_CONFIRM_COPY } from "@/components/profile/RestoreConfirmDialog/RestoreConfirmDialog.copy";

afterEach(cleanup);

const EXPORTED_AT = "Dec 16, 2026, 10:00 AM";

function renderDialog(overrides: Partial<RestoreConfirmDialogProps> = {}) {
  render(
    <RestoreConfirmDialog
      exportedAt={EXPORTED_AT}
      onCancel={vi.fn()}
      onConfirm={vi.fn()}
      onExport={() => Promise.resolve("export.json")}
      {...overrides}
    />,
  );
}

function button(name: string) {
  return screen.getByRole<HTMLButtonElement>("button", { name });
}

async function clickExportFirst() {
  await act(async () => {
    fireEvent.click(button(RESTORE_CONFIRM_COPY.exportFirstButton));
    await Promise.resolve();
  });
}

describe("RestoreConfirmDialog", () => {
  it("is closed when no file is chosen", () => {
    renderDialog({ exportedAt: undefined });
    expect(screen.queryByRole("alertdialog")).toBeNull();
  });

  it("says the restore replaces everything and can't be undone", () => {
    renderDialog();
    expect(
      screen.getByText(RESTORE_CONFIRM_COPY.description(EXPORTED_AT)),
    ).toBeDefined();
  });

  it("suggests exporting first", () => {
    renderDialog();
    expect(screen.getByText(RESTORE_CONFIRM_COPY.exportHint)).toBeDefined();
  });

  it("confirms when Replace all my data is clicked", () => {
    const onConfirm = vi.fn();
    renderDialog({ onConfirm });
    fireEvent.click(button(RESTORE_CONFIRM_COPY.confirmButton));
    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it("won't confirm while the current data is still exporting", () => {
    renderDialog({ onExport: () => new Promise(() => undefined) });
    fireEvent.click(button(RESTORE_CONFIRM_COPY.exportFirstButton));
    expect(button(RESTORE_CONFIRM_COPY.confirmButton).disabled).toBe(true);
  });

  it("won't start a second export while one runs", () => {
    renderDialog({ onExport: () => new Promise(() => undefined) });
    fireEvent.click(button(RESTORE_CONFIRM_COPY.exportFirstButton));
    expect(button(RESTORE_CONFIRM_COPY.exporting).disabled).toBe(true);
  });

  it("names the exported file once it is downloading", async () => {
    renderDialog({ onExport: () => Promise.resolve("backup.json") });
    await clickExportFirst();
    expect(screen.getByRole("status").textContent).toBe(
      RESTORE_CONFIRM_COPY.exported("backup.json"),
    );
  });

  it("confirms once the export has finished", async () => {
    renderDialog();
    await clickExportFirst();
    expect(button(RESTORE_CONFIRM_COPY.confirmButton).disabled).toBe(false);
  });

  it("says when the export failed", async () => {
    renderDialog({ onExport: () => Promise.reject(new Error("offline")) });
    await clickExportFirst();
    expect(screen.getByRole("alert").textContent).toBe(
      RESTORE_CONFIRM_COPY.exportError,
    );
  });
});
