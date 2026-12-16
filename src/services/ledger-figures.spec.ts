import { afterEach, describe, expect, it, vi } from "vitest";

import { getLedgerMonthFigures } from "@/services/ledger-figures";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  vi.clearAllMocks();
});

describe("getLedgerMonthFigures", () => {
  it("requests the month's figures", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ month: "2026-12", ledgers: [] })),
    );
    await getLedgerMonthFigures("2026-12");
    expect(fetchMock).toHaveBeenCalledWith("/api/ledger-figures?month=2026-12");
  });

  it("returns the ledger figures", async () => {
    const ledgers = [{ ledgerId: "a", monthlyInvestmentTarget: 25 }];
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify({ month: "2026-12", ledgers })),
    );
    expect(await getLedgerMonthFigures("2026-12")).toEqual(ledgers);
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(getLedgerMonthFigures("2026-12")).rejects.toThrow("500");
  });
});
