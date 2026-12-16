import { describe, expect, it } from "vitest";

import { withCashCapChanges } from "@/components/ledger-transactions/history-rows";
import type { CashCapChange } from "@/lib/ledgers/cash-cap";

function makeChange(day: string): CashCapChange {
  return { day, kind: "changed", cashCap: 500, previousCashCap: 200 };
}

/** Each row as a short label: a transaction's id, or `cap <day>`. */
function labels(
  transactions: { id: string; date: string }[],
  changes: CashCapChange[],
) {
  return withCashCapChanges(transactions, changes).map((row) =>
    row.kind === "transaction" ? row.transaction.id : `cap ${row.change.day}`,
  );
}

describe("withCashCapChanges", () => {
  it("puts a change ahead of the transactions on its day", () => {
    expect(
      labels(
        [
          { id: "a", date: "2026-03-04" },
          { id: "b", date: "2026-03-05" },
          { id: "c", date: "2026-03-05" },
        ],
        [makeChange("2026-03-05")],
      ),
    ).toEqual(["a", "cap 2026-03-05", "b", "c"]);
  });

  it("puts a change between the days around it", () => {
    expect(
      labels(
        [
          { id: "a", date: "2026-03-04" },
          { id: "b", date: "2026-03-09" },
        ],
        [makeChange("2026-03-06")],
      ),
    ).toEqual(["a", "cap 2026-03-06", "b"]);
  });

  it("keeps changes before the first transaction and after the last", () => {
    expect(
      labels(
        [{ id: "a", date: "2026-03-04" }],
        [makeChange("2026-03-01"), makeChange("2026-03-10")],
      ),
    ).toEqual(["cap 2026-03-01", "a", "cap 2026-03-10"]);
  });

  it("puts changes given out of order into day order", () => {
    expect(
      labels(
        [{ id: "a", date: "2026-03-04" }],
        [makeChange("2026-03-10"), makeChange("2026-03-01")],
      ),
    ).toEqual(["cap 2026-03-01", "a", "cap 2026-03-10"]);
  });

  it("lists the transactions alone without changes", () => {
    expect(labels([{ id: "a", date: "2026-03-04" }], [])).toEqual(["a"]);
  });
});
