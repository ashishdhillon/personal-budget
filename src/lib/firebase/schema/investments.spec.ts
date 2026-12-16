import { describe, expect, it } from "vitest";

import {
  firebaseToInvestmentAccount,
  investmentAccountToFirebase,
} from "@/lib/firebase/schema/investments";

describe("investmentAccountToFirebase", () => {
  it("serializes all fields without the id", () => {
    const result = investmentAccountToFirebase({
      name: "Rearguard Brokerage",
      targetPercent: 60,
    });
    expect(result).toEqual({
      name: "Rearguard Brokerage",
      targetPercent: 60,
    });
  });
});

describe("firebaseToInvestmentAccount", () => {
  it("sets id from the parameter", () => {
    const result = firebaseToInvestmentAccount("acct-1", {
      name: "Employer 401k",
      targetPercent: 40,
    });
    expect(result.id).toBe("acct-1");
  });

  it("maps the stored target percent", () => {
    const result = firebaseToInvestmentAccount("acct-1", {
      name: "Employer 401k",
      targetPercent: 40,
    });
    expect(result.targetPercent).toBe(40);
  });

  it("drops a current percent stored before it was derived", () => {
    const result = firebaseToInvestmentAccount("acct-1", {
      currentPercent: 25,
      name: "Employer 401k",
      targetPercent: 40,
    });
    expect(result).toEqual({
      id: "acct-1",
      name: "Employer 401k",
      targetPercent: 40,
    });
  });

  it("round-trips through serialization", () => {
    const original = {
      name: "Roth IRA",
      targetPercent: 18,
    };
    const firebase = investmentAccountToFirebase(original);
    const result = firebaseToInvestmentAccount("acct-2", firebase);
    expect(result.name).toBe(original.name);
    expect(result.targetPercent).toBe(original.targetPercent);
  });
});
