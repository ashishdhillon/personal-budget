import { afterEach, describe, expect, it, vi } from "vitest";

import { getExpenseHistory } from "@/services/expense-history";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  vi.clearAllMocks();
});

const HISTORY = {
  average: 131,
  months: [{ amount: 131, estimated: false, month: "2026-11" }],
};

describe("getExpenseHistory", () => {
  it("requests the expense's history up to the month", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(HISTORY)));
    await getExpenseHistory("exp/1", "2026-11");
    expect(fetchMock).toHaveBeenCalledWith(
      "/api/reconciliation-expenses/exp%2F1/history?month=2026-11",
    );
  });

  it("returns the history", async () => {
    fetchMock.mockResolvedValue(new Response(JSON.stringify(HISTORY)));
    expect(await getExpenseHistory("electric", "2026-11")).toEqual(HISTORY);
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(getExpenseHistory("electric", "2026-11")).rejects.toThrow(
      "500",
    );
  });
});
