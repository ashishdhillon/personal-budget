import { describe, expect, it } from "vitest";

import { firebaseToReconciliation } from "@/lib/firebase/schema/reconciliations";
import { buildProfiles } from "@/server/test-user/staging-profiles";

const reconciliations = Object.entries(buildProfiles().active.reconciliations);

describe("the active profile's reconciliations", () => {
  it.each(reconciliations)("reads %s", (month, stored) => {
    expect(() => firebaseToReconciliation(month, stored)).not.toThrow();
  });

  it("has several closed months", () => {
    expect(
      reconciliations.filter(
        ([month, stored]) =>
          firebaseToReconciliation(month, stored).closed !== undefined,
      ),
    ).toHaveLength(9);
  });
});
