import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchApi } from "@/services/api-fetch";

const { noteUnreadableRecords } = vi.hoisted(() => ({
  noteUnreadableRecords: vi.fn(),
}));

vi.mock("@/lib/firebase/unreadable-records", () => ({
  noteUnreadableRecords,
  UNREADABLE_RECORDS_HEADER: "x-unreadable-records",
  unreadableRecordsGeneration: () => 7,
}));

afterEach(() => {
  noteUnreadableRecords.mockReset();
  vi.unstubAllGlobals();
});

function respondWith(headers: Record<string, string>): void {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue(new Response("{}", { headers })),
  );
}

describe("fetchApi", () => {
  it("passes the records the server couldn't read to the store", async () => {
    respondWith({ "x-unreadable-records": "named-records" });
    await fetchApi("/api/ledgers");
    expect(noteUnreadableRecords).toHaveBeenCalledWith("named-records", 7);
  });

  it("notes nothing when the response names no records", async () => {
    respondWith({});
    await fetchApi("/api/ledgers");
    expect(noteUnreadableRecords).not.toHaveBeenCalled();
  });
});
