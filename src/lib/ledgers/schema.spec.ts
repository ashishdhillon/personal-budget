import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  createLedgerSchema,
  ledgerIdSchema,
  updateLedgerSchema,
} from "@/lib/ledgers/schema";

describe("ledgerIdSchema", () => {
  it("accepts a valid key", () => {
    expect(ledgerIdSchema.safeParse("ledger-abc123").success).toBe(true);
  });

  it("rejects an empty string", () => {
    expect(ledgerIdSchema.safeParse("").success).toBe(false);
  });

  it("rejects a value containing a forward slash", () => {
    expect(ledgerIdSchema.safeParse("a/b").success).toBe(false);
  });
});

describe("createLedgerSchema", () => {
  it("accepts a name with an optional cash cap", () => {
    const result = createLedgerSchema.safeParse({
      name: "Groceries",
      cashCap: 300,
    });
    expect(result.success).toBe(true);
  });

  it("rejects an empty name", () => {
    const result = createLedgerSchema.safeParse({ name: "   " });
    expect(result.success).toBe(false);
  });

  it("rejects a negative cash cap", () => {
    const result = createLedgerSchema.safeParse({
      name: "Groceries",
      cashCap: -5,
    });
    expect(result.success).toBe(false);
  });
});

describe("updateLedgerSchema", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date("2026-03-05T12:00:00.000Z") });
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("accepts a partial update with one field", () => {
    const result = updateLedgerSchema.safeParse({ name: "Rent" });
    expect(result.success).toBe(true);
  });

  it("accepts clearing the cash cap with null", () => {
    const result = updateLedgerSchema.safeParse({
      cashCap: null,
      changedOn: "2026-03-05",
    });
    expect(result.success).toBe(true);
  });

  it("rejects a cash cap change without the day it is made", () => {
    const result = updateLedgerSchema.safeParse({ cashCap: 500 });
    expect(result.success).toBe(false);
  });

  it("rejects a change day that is not a calendar day", () => {
    const result = updateLedgerSchema.safeParse({
      cashCap: 500,
      changedOn: "2026-3-5",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a cash cap change dated in the past", () => {
    const result = updateLedgerSchema.safeParse({
      cashCap: 500,
      changedOn: "2026-03-01",
    });
    expect(result.success).toBe(false);
  });

  it("rejects a cash cap change dated in the future", () => {
    const result = updateLedgerSchema.safeParse({
      cashCap: 500,
      changedOn: "2026-03-09",
    });
    expect(result.success).toBe(false);
  });

  it("rejects an update with only a change day", () => {
    const result = updateLedgerSchema.safeParse({ changedOn: "2026-03-05" });
    expect(result.success).toBe(false);
  });

  it("rejects an empty update object", () => {
    const result = updateLedgerSchema.safeParse({});
    expect(result.success).toBe(false);
  });

  it("reports the empty-update message on an empty update object", () => {
    const result = updateLedgerSchema.safeParse({});
    expect(result.error?.issues[0]?.message).toBe(
      "At least one field must be provided",
    );
  });
});
