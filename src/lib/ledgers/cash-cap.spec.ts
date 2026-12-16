import { describe, expect, it } from "vitest";

import {
  cashCapBefore,
  cashCapChangeDay,
  cashCapChanges,
  cashCapOn,
  withCashCapRecorded,
} from "@/lib/ledgers/cash-cap";

// $100 until Mar 5, $250 until Mar 8, $600 from then on.
const ledger = {
  cashCap: 600,
  priorSettings: {
    "2026-03-05": { cashCap: 100 },
    "2026-03-08": { cashCap: 250 },
  },
};

describe("cashCapOn", () => {
  it("uses the earliest recorded cap before its first change", () => {
    expect(cashCapOn(ledger, "2026-03-01")).toBe(100);
  });

  it("applies a change from its own day", () => {
    expect(cashCapOn(ledger, "2026-03-05")).toBe(250);
  });

  it("uses the current cap from the latest change on", () => {
    expect(cashCapOn(ledger, "2026-03-08")).toBe(600);
  });

  it("uses the current cap when nothing changed", () => {
    expect(cashCapOn({ cashCap: 300 }, "2026-03-01")).toBe(300);
  });

  it("reads a recorded no-cap entry as no cap", () => {
    expect(
      cashCapOn(
        {
          cashCap: 300,
          priorSettings: { "2026-03-05": { cashCap: undefined } },
        },
        "2026-03-01",
      ),
    ).toBeUndefined();
  });
});

describe("cashCapBefore", () => {
  it("leaves out a change on the day itself", () => {
    expect(cashCapBefore(ledger, "2026-03-08")).toBe(250);
  });

  it("uses the current cap after the latest change", () => {
    expect(cashCapBefore(ledger, "2026-03-09")).toBe(600);
  });
});

describe("withCashCapRecorded", () => {
  it("records the replaced cap under the day of the change", () => {
    expect(
      withCashCapRecorded({ cashCap: 200 }, { cashCap: 500 }, "2026-03-05"),
    ).toEqual({
      cashCap: 500,
      priorSettings: { "2026-03-05": { cashCap: 200 } },
    });
  });

  it("records no cap when a cap is added", () => {
    expect(
      withCashCapRecorded({}, { cashCap: 500 }, "2026-03-05").priorSettings,
    ).toEqual({ "2026-03-05": { cashCap: undefined } });
  });

  it("records nothing when the cap is unchanged", () => {
    expect(
      withCashCapRecorded({ cashCap: 200 }, { cashCap: 200 }, "2026-03-05"),
    ).toEqual({ cashCap: 200 });
  });

  it("keeps the cap from before the first of several changes on one day", () => {
    const first = withCashCapRecorded(
      { cashCap: 200 },
      { cashCap: 500 },
      "2026-03-05",
    );
    expect(
      withCashCapRecorded(first, { ...first, cashCap: 800 }, "2026-03-05")
        .priorSettings,
    ).toEqual({ "2026-03-05": { cashCap: 200 } });
  });

  it("keeps earlier days' entries", () => {
    expect(
      withCashCapRecorded(ledger, { ...ledger, cashCap: 700 }, "2026-03-12")
        .priorSettings,
    ).toEqual({ ...ledger.priorSettings, "2026-03-12": { cashCap: 600 } });
  });

  it("records a change dated before the latest recorded change with it", () => {
    expect(
      withCashCapRecorded(ledger, { ...ledger, cashCap: 700 }, "2026-03-06")
        .priorSettings,
    ).toEqual(ledger.priorSettings);
  });
});

describe("cashCapChangeDay", () => {
  it("keeps the day of a change after the latest recorded one", () => {
    expect(cashCapChangeDay(ledger, "2026-03-09")).toBe("2026-03-09");
  });

  it("moves a change dated earlier to the latest recorded change", () => {
    expect(cashCapChangeDay(ledger, "2026-03-06")).toBe("2026-03-08");
  });
});

describe("cashCapChanges", () => {
  it("lists each change with the cap it set and the cap it replaced", () => {
    expect(cashCapChanges(ledger)).toEqual([
      {
        day: "2026-03-05",
        kind: "changed",
        cashCap: 250,
        previousCashCap: 100,
      },
      {
        day: "2026-03-08",
        kind: "changed",
        cashCap: 600,
        previousCashCap: 250,
      },
    ]);
  });

  it("leaves out a day whose changes cancel out", () => {
    expect(
      cashCapChanges({
        cashCap: 300,
        priorSettings: {
          "2026-04-02": { cashCap: 300 },
          "2026-04-03": { cashCap: 300 },
        },
      }),
    ).toEqual([]);
  });

  it("lists a cap added to a ledger that had none", () => {
    expect(
      cashCapChanges({
        cashCap: 300,
        priorSettings: { "2026-04-02": { cashCap: undefined } },
      }),
    ).toEqual([{ day: "2026-04-02", kind: "set", cashCap: 300 }]);
  });

  it("lists a removed cap", () => {
    expect(
      cashCapChanges({
        cashCap: undefined,
        priorSettings: { "2026-04-02": { cashCap: 300 } },
      }),
    ).toEqual([{ day: "2026-04-02", kind: "removed", previousCashCap: 300 }]);
  });

  it("lists changes in day order whatever order the keys are stored in", () => {
    expect(
      cashCapChanges({
        cashCap: 600,
        priorSettings: {
          "2026-03-08": { cashCap: 250 },
          "2026-03-05": { cashCap: 100 },
        },
      }).map((change) => change.day),
    ).toEqual(["2026-03-05", "2026-03-08"]);
  });

  it("lists nothing for a ledger without history", () => {
    expect(cashCapChanges({ cashCap: 600 })).toEqual([]);
  });
});
