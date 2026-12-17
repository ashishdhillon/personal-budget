import { describe, expect, it } from "vitest";

import { parseAmountText } from "@/components/currency-input/parse-amount-text";

describe("parseAmountText", () => {
  it("reads a plain amount", () => {
    expect(parseAmountText("1250.75")).toEqual({
      amount: 1250.75,
      kind: "amount",
    });
  });

  it("drops thousands separators", () => {
    expect(parseAmountText("1,234,567.89")).toEqual({
      amount: 1234567.89,
      kind: "amount",
    });
  });

  it("drops a pasted $ and spaces", () => {
    expect(parseAmountText(" $1,250 ")).toEqual({
      amount: 1250,
      kind: "amount",
    });
  });

  it("reads a negative amount", () => {
    expect(parseAmountText("-50.5")).toEqual({ amount: -50.5, kind: "amount" });
  });

  it("reads a trailing decimal point as the whole amount", () => {
    expect(parseAmountText("12.")).toEqual({ amount: 12, kind: "amount" });
  });

  it("reads a leading decimal point", () => {
    expect(parseAmountText(".5")).toEqual({ amount: 0.5, kind: "amount" });
  });

  it("rejects a minus sign for an amount that can't be negative", () => {
    expect(parseAmountText("-5", { nonNegative: true })).toEqual({
      kind: "invalid",
    });
  });

  it.each(["", "-", ".", "-."])("treats %j as empty", (text) => {
    expect(parseAmountText(text)).toEqual({ kind: "empty" });
  });

  it.each(["abc", "12a", "1.2.3", "5-", "--5", "1e3"])("rejects %j", (text) => {
    expect(parseAmountText(text)).toEqual({ kind: "invalid" });
  });

  it.each([
    ["-0", {}],
    ["-0.001", { roundToCents: true }],
  ])("reads %j as a positive zero", (text, options) => {
    const parsed = parseAmountText(text, options);
    expect(parsed.kind === "amount" && Object.is(parsed.amount, 0)).toBe(true);
  });

  it("rejects a third decimal place", () => {
    expect(parseAmountText("12.345")).toEqual({ kind: "invalid" });
  });

  it("rounds a third decimal place to cents when asked", () => {
    expect(parseAmountText("1,250.755", { roundToCents: true })).toEqual({
      amount: 1250.76,
      kind: "amount",
    });
  });
});
