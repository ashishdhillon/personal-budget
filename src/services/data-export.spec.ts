// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { DataExportTooLargeError } from "@/lib/data-export/format";
import { downloadDataExport } from "@/services/data-export";

const fetchMock = vi.fn();
const revokeObjectURL = vi.fn();
const click = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("fetch", fetchMock);
  vi.stubGlobal("URL", {
    createObjectURL: vi.fn(() => "blob:export"),
    revokeObjectURL,
  });
  vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
    this: HTMLAnchorElement,
  ) {
    click(this.download);
  });
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  fetchMock.mockReset();
  revokeObjectURL.mockReset();
  click.mockReset();
});

describe("downloadDataExport", () => {
  it("requests the export from /api/export", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    await downloadDataExport();
    expect(fetchMock.mock.calls[0]?.[0]).toBe("/api/export");
  });

  it("downloads the response as a dated JSON file", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    await downloadDataExport();
    expect(click.mock.calls[0]?.[0]).toMatch(
      /^personal-budget-export-\d{4}-\d{2}-\d{2}-\d{4}\.json$/,
    );
  });

  it("keeps the file's URL alive after the download starts", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    await downloadDataExport();
    expect(revokeObjectURL).not.toHaveBeenCalled();
  });

  it("releases the file's URL a minute later", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    await downloadDataExport();
    vi.advanceTimersByTime(60_000);
    expect(revokeObjectURL.mock.calls).toEqual([["blob:export"]]);
  });

  it("resolves to the downloaded file's name", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    const filename = await downloadDataExport();
    expect(filename).toBe(click.mock.calls[0]?.[0]);
  });

  it("rejects with DataExportTooLargeError on 413", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 413 }));
    await expect(downloadDataExport()).rejects.toThrow(DataExportTooLargeError);
  });

  it("rejects when the request fails", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 401 }));
    await expect(downloadDataExport()).rejects.toThrow("401");
  });

  it("downloads nothing when the request fails", async () => {
    fetchMock.mockResolvedValue(new Response("", { status: 401 }));
    await downloadDataExport().catch(() => undefined);
    expect(click).not.toHaveBeenCalled();
  });
});
