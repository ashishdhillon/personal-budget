import { describe, expect, it } from "vitest";

import { withGoalFunding } from "@/lib/funded-savings-goals";
import { computeLedgerGoalFunding } from "@/lib/goal-ledger-funding";
import {
  makeDeposit,
  makeExpense,
  makeGoal,
} from "@/lib/goal-ledger-funding-tests/fixtures";

const first = makeGoal({ id: "first", priority: 1 });
const second = makeGoal({ id: "second", priority: 2 });

describe("computeLedgerGoalFunding — deposits", () => {
  it("splits a deposit across open goals by priority", () => {
    const { funded } = computeLedgerGoalFunding(
      [first, second],
      [makeDeposit("2026-01-05", 300)],
    );
    expect(funded).toEqual({ first: 200, second: 100 });
  });

  it("gives a goal no more than its target", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...first, targetAmount: 50 }, second],
      [makeDeposit("2026-01-05", 300)],
    );
    expect(funded).toEqual({ first: 50, second: 250 });
  });

  it("keeps what no goal can take as unassigned money", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [{ ...first, targetAmount: 120 }],
      [makeDeposit("2026-01-05", 300)],
    );
    expect(unassigned).toBe(180);
  });

  it("follows a past deposit that was edited", () => {
    const { funded } = computeLedgerGoalFunding(
      [first],
      [makeDeposit("2026-01-05", 450)],
    );
    expect(funded["first"]).toBe(450);
  });

  it("drops a past deposit that was deleted", () => {
    const { funded } = computeLedgerGoalFunding([first], []);
    expect(funded["first"]).toBe(0);
  });

  it("gives nothing from deposits made before the goal was created", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...first, createdAt: "2026-02-01" }],
      [makeDeposit("2026-01-05", 300)],
    );
    expect(funded["first"]).toBe(0);
  });

  it("never hands out earlier unassigned money to a later goal", () => {
    const { funded } = computeLedgerGoalFunding(
      [{ ...first, createdAt: "2026-02-01" }],
      [makeDeposit("2026-01-05", 300), makeDeposit("2026-02-05", 40)],
    );
    expect(funded["first"]).toBe(40);
  });

  it("nets a day's expenses against its deposits", () => {
    const { funded } = computeLedgerGoalFunding(
      [first],
      [makeDeposit("2026-01-05", 300), makeExpense("2026-01-05", 120)],
    );
    expect(funded["first"]).toBe(180);
  });

  it("refills an overspent ledger before funding goals", () => {
    const { funded } = computeLedgerGoalFunding(
      [first],
      [makeExpense("2026-01-02", 100), makeDeposit("2026-01-05", 300)],
    );
    expect(funded["first"]).toBe(200);
  });

  it("takes spending beyond unassigned money out of later deposits, not goals", () => {
    const result = computeLedgerGoalFunding(
      [first],
      [
        makeDeposit("2026-01-02", 300),
        makeExpense("2026-01-03", 100),
        makeDeposit("2026-01-05", 150),
      ],
    );
    expect(result.funded["first"]).toBe(350);
  });

  it("leaves negative unassigned money when spending ate into goal money", () => {
    const { unassigned } = computeLedgerGoalFunding(
      [first],
      [makeDeposit("2026-01-02", 300), makeExpense("2026-01-03", 100)],
    );
    expect(unassigned).toBe(-100);
  });

  it("records what each day's deposits offered the goals", () => {
    const { inflows } = computeLedgerGoalFunding(
      [first],
      [
        makeExpense("2026-01-02", 100),
        makeDeposit("2026-01-05", 300),
        makeDeposit("2026-02-05", 50),
      ],
    );
    expect(inflows).toEqual([
      { date: "2026-01-05", amount: 200 },
      { date: "2026-02-05", amount: 50 },
    ]);
  });
});

describe("withGoalFunding", () => {
  it("funds each goal from its own ledger's transactions", () => {
    const result = withGoalFunding(
      [first, { ...second, ledgerId: "ledger-2", priority: 1 }],
      [
        makeDeposit("2026-01-05", 300),
        makeDeposit("2026-01-05", 70, { ledgerId: "ledger-2" }),
      ],
    );
    expect(result.map((goal) => goal.fundedAmount)).toEqual([300, 70]);
  });
});
