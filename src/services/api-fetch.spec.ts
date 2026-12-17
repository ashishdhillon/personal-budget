import { afterEach, describe, expect, it, vi } from "vitest";

import { fetchApi } from "@/services/api-fetch";

const { noteUnreadableRecords, store } = vi.hoisted(() => ({
  noteUnreadableRecords: vi.fn(),
  store: { generation: 7 },
}));

vi.mock("@/lib/firebase/unreadable-records", () => ({
  noteUnreadableRecords,
  UNREADABLE_RECORDS_HEADER: "x-unreadable-records",
  unreadableRecordsGeneration: () => store.generation,
}));

afterEach(() => {
  noteUnreadableRecords.mockReset();
  store.generation = 7;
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

  it("passes the generation from before the request was sent", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => {
        store.generation = 8;
        return Promise.resolve(
          new Response("{}", {
            headers: { "x-unreadable-records": "named-records" },
          }),
        );
      }),
    );
    await fetchApi("/api/ledgers");
    expect(noteUnreadableRecords).toHaveBeenCalledWith("named-records", 7);
  });

  it("notes nothing when the response names no records", async () => {
    respondWith({});
    await fetchApi("/api/ledgers");
    expect(noteUnreadableRecords).not.toHaveBeenCalled();
  });
});
