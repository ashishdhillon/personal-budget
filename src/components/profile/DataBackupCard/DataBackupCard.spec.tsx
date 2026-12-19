import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { DataBackupCard } from "@/components/profile/DataBackupCard";
import { DATA_BACKUP_COPY } from "@/components/profile/DataBackupCard/DataBackupCard.copy";
import { RESTORE_CONFIRM_COPY } from "@/components/profile/RestoreConfirmDialog/RestoreConfirmDialog.copy";
import { DataExportTooLargeError } from "@/lib/data-export/format";

afterEach(cleanup);

const restoreNothing = () => Promise.resolve();

const RESTORABLE_EXPORT = JSON.stringify({
  data: {},
  exportedAt: "2026-12-16T18:00:00.000Z",
  format: "personal-budget-export",
  version: 1,
});

function exportButton() {
  return screen.getByRole<HTMLButtonElement>("button", {
    name: DATA_BACKUP_COPY.exportButton,
  });
}

async function clickExport() {
  await act(async () => {
    fireEvent.click(exportButton());
    await Promise.resolve();
  });
}

describe("DataBackupCard", () => {
  it("calls onExport when the export button is clicked", () => {
    const onExport = vi.fn(() => Promise.resolve("export.json"));
    render(<DataBackupCard onRestore={restoreNothing} onExport={onExport} />);
    fireEvent.click(exportButton());
    expect(onExport).toHaveBeenCalledOnce();
  });

  it("disables the button while the export downloads", () => {
    render(
      <DataBackupCard
        onRestore={restoreNothing}
        onExport={() => new Promise(() => undefined)}
      />,
    );
    fireEvent.click(exportButton());
    expect(
      screen.getByRole<HTMLButtonElement>("button", {
        name: DATA_BACKUP_COPY.exporting,
      }).disabled,
    ).toBe(true);
  });

  it("shows an error when the export fails", async () => {
    render(
      <DataBackupCard
        onRestore={restoreNothing}
        onExport={() => Promise.reject(new Error("offline"))}
      />,
    );
    await clickExport();
    expect(screen.getByRole("alert").textContent).toBe(
      DATA_BACKUP_COPY.exportError,
    );
  });

  it("says when the export is too large, since retrying won't help", async () => {
    render(
      <DataBackupCard
        onRestore={restoreNothing}
        onExport={() => Promise.reject(new DataExportTooLargeError())}
      />,
    );
    await clickExport();
    expect(screen.getByRole("alert").textContent).toBe(
      DATA_BACKUP_COPY.exportTooLarge,
    );
  });

  it("names the downloaded file once the export is done", async () => {
    render(
      <DataBackupCard
        onRestore={restoreNothing}
        onExport={() =>
          Promise.resolve("personal-budget-export-2026-12-16-1432.json")
        }
      />,
    );
    await clickExport();
    expect(screen.getByRole("status").textContent).toBe(
      DATA_BACKUP_COPY.exported("personal-budget-export-2026-12-16-1432.json"),
    );
  });

  it("offers its own export from the restore dialog", async () => {
    const onExport = vi.fn(() => Promise.resolve("export.json"));
    const { container } = render(
      <DataBackupCard onExport={onExport} onRestore={restoreNothing} />,
    );
    const input =
      container.querySelector<HTMLInputElement>('input[type="file"]');
    if (!input) {
      throw new Error("no file input");
    }
    const file = new File([RESTORABLE_EXPORT], "export.json", {
      type: "application/json",
    });
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    fireEvent.click(
      screen.getByRole("button", {
        name: RESTORE_CONFIRM_COPY.exportFirstButton,
      }),
    );
    expect(onExport).toHaveBeenCalledOnce();
  });
});
