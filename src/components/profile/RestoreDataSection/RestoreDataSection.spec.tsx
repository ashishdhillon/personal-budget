import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { RESTORE_CONFIRM_COPY } from "@/components/profile/RestoreConfirmDialog/RestoreConfirmDialog.copy";
import { RestoreDataSection } from "@/components/profile/RestoreDataSection";
import { RESTORE_DATA_COPY } from "@/components/profile/RestoreDataSection/RestoreDataSection.copy";
import { DataRestoreError } from "@/lib/data-export/restore-error";
import { dateTimeFormatter } from "@/lib/dates";

afterEach(cleanup);

const EXPORT_TEXT = JSON.stringify({
  data: { settings: { reconciliationPosture: "balanced" } },
  exportedAt: "2026-12-16T18:00:00.000Z",
  format: "personal-budget-export",
  version: 1,
});

function renderSection(
  onRestore: (text: string) => Promise<void> = () => Promise.resolve(),
  onExport: () => Promise<string> = () => Promise.resolve("export.json"),
) {
  const view = render(
    <RestoreDataSection onExport={onExport} onRestore={onRestore} />,
  );
  const input =
    view.container.querySelector<HTMLInputElement>('input[type="file"]');
  if (!input) {
    throw new Error("no file input");
  }
  return input;
}

async function chooseFile(input: HTMLInputElement, text: string) {
  const file = new File([text], "export.json", { type: "application/json" });
  await act(async () => {
    fireEvent.change(input, { target: { files: [file] } });
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

async function confirmRestore() {
  await act(async () => {
    fireEvent.click(
      screen.getByRole("button", { name: RESTORE_CONFIRM_COPY.confirmButton }),
    );
    await new Promise((resolve) => setTimeout(resolve, 0));
  });
}

describe("RestoreDataSection", () => {
  it("asks to confirm replacing all data once a valid export is chosen", async () => {
    await chooseFile(renderSection(), EXPORT_TEXT);
    expect(
      screen.getByRole("alertdialog", { name: RESTORE_CONFIRM_COPY.title }),
    ).toBeDefined();
  });

  it("restores nothing until the user confirms", async () => {
    const onRestore = vi.fn(() => Promise.resolve());
    await chooseFile(renderSection(onRestore), EXPORT_TEXT);
    expect(onRestore).not.toHaveBeenCalled();
  });

  it("restores the file's text when confirmed", async () => {
    const onRestore = vi.fn((_text: string) => Promise.resolve());
    await chooseFile(renderSection(onRestore), EXPORT_TEXT);
    await confirmRestore();
    expect(onRestore.mock.calls).toEqual([[EXPORT_TEXT]]);
  });

  it("restores nothing when cancelled", async () => {
    const onRestore = vi.fn(() => Promise.resolve());
    await chooseFile(renderSection(onRestore), EXPORT_TEXT);
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: RESTORE_CONFIRM_COPY.cancelButton }),
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(onRestore).not.toHaveBeenCalled();
  });

  it("offers to export the current data from the dialog", async () => {
    const onExport = vi.fn(() => Promise.resolve("export.json"));
    await chooseFile(
      renderSection(() => Promise.resolve(), onExport),
      EXPORT_TEXT,
    );
    fireEvent.click(
      screen.getByRole("button", {
        name: RESTORE_CONFIRM_COPY.exportFirstButton,
      }),
    );
    expect(onExport).toHaveBeenCalledOnce();
  });

  it("confirms a finished restore", async () => {
    await chooseFile(renderSection(), EXPORT_TEXT);
    await confirmRestore();
    expect(screen.getByRole("status").textContent).toBe(
      RESTORE_DATA_COPY.restored(
        dateTimeFormatter.format(new Date("2026-12-16T18:00:00.000Z")),
      ),
    );
  });

  it("refuses a file that isn't an export without asking to confirm", async () => {
    await chooseFile(renderSection(), "{}");
    expect(screen.getByRole("alert").textContent).toContain(
      RESTORE_DATA_COPY.failure["not-an-export"],
    );
  });

  it("names where an unstorable value is, so the file can be fixed", async () => {
    await chooseFile(
      renderSection(),
      EXPORT_TEXT.replace('"settings"', '"bad.key"'),
    );
    expect(screen.getByRole("alert").textContent).toContain(
      RESTORE_DATA_COPY.unstorable["bad-key"]("data/bad.key"),
    );
  });

  it("names where the server found an unstorable value", async () => {
    const input = renderSection(() =>
      Promise.reject(
        new DataRestoreError("unstorable", {
          path: ["data", "settings"],
          reason: "too-deep",
        }),
      ),
    );
    await chooseFile(input, EXPORT_TEXT);
    await confirmRestore();
    expect(screen.getByRole("alert").textContent).toContain(
      RESTORE_DATA_COPY.unstorable["too-deep"]("data/settings"),
    );
  });

  it("says the restore failed when the chosen file can't be read", async () => {
    const input = renderSection();
    const file = new File(["{}"], "export.json");
    vi.spyOn(file, "text").mockRejectedValue(new Error("unreadable"));
    await act(async () => {
      fireEvent.change(input, { target: { files: [file] } });
      await new Promise((resolve) => setTimeout(resolve, 0));
    });
    expect(screen.getByRole("alert").textContent).toContain(
      RESTORE_DATA_COPY.failure.failed,
    );
  });

  it("refuses a file that isn't JSON", async () => {
    await chooseFile(renderSection(), "not json");
    expect(screen.getByRole("alert").textContent).toContain(
      RESTORE_DATA_COPY.failure["not-json"],
    );
  });

  it("shows the problem the server gives for a refused restore", async () => {
    await chooseFile(
      renderSection(() => Promise.reject(new DataRestoreError("unstorable"))),
      EXPORT_TEXT,
    );
    await confirmRestore();
    expect(screen.getByRole("alert").textContent).toContain(
      RESTORE_DATA_COPY.failure.unstorable,
    );
  });
});
