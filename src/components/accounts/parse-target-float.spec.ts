import { describe, expect, it } from "vitest";

import { parseTargetFloat } from "@/components/accounts/parse-target-float";
import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";

const { Investment, LongTerm, Reserve, ShortTerm } = ReconciliationAccountTier;

describe("parseTargetFloat", () => {
  it.each([
    ["0", 0],
    [" 2000.50 ", 2000.5],
    [".5", 0.5],
  ])("accepts %j", (text, value) => {
    expect(parseTargetFloat(text, ShortTerm)).toEqual({ value });
  });

  it.each(["-5", "-0", "abc", "12abc", "Infinity"])("rejects %j", (text) => {
    expect(parseTargetFloat(text, LongTerm)).toEqual({
      error: TARGET_FLOAT_FIELD_COPY.invalidError,
    });
  });

  it.each([ShortTerm, Reserve])("requires a float for %s", (tier) => {
    expect(parseTargetFloat(" ", tier)).toEqual({
      error: TARGET_FLOAT_FIELD_COPY.requiredError,
    });
  });

  it("allows a blank float for long-term", () => {
    expect(parseTargetFloat("", LongTerm)).toEqual({});
  });

  it("ignores the float of a type that has none", () => {
    expect(parseTargetFloat("500", Investment)).toEqual({});
  });
});
