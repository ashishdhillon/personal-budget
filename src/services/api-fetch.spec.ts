import { afterEach, describe, expect, it, vi } from "vitest";

import { UNREADABLE_RECORDS_HEADER } from "@/lib/firebase/schema/unreadable-records";
import { fetchApi } from "@/services/api-fetch";

const { noteUnreadableRecords } = vi.hoisted(() => ({
  noteUnreadableRecords: vi.fn(),
}));

vi.mock("@/lib/firebase/schema/unreadable-records", () => ({
  noteUnreadableRecords,
  UNREADABLE_RECORDS_HEADER: "x-unreadable-records",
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
    respondWith({ [UNREADABLE_RECORDS_HEADER]: '["ledger-1"]' });
    await fetchApi("/api/ledgers");
    expect(noteUnreadableRecords).toHaveBeenCalledWith('["ledger-1"]');
  });

  it("notes nothing when the response names no records", async () => {
    respondWith({});
    await fetchApi("/api/ledgers");
    expect(noteUnreadableRecords).not.toHaveBeenCalled();
  });
});
