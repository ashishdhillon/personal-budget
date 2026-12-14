import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import { reconciliationToFirebase } from "@/lib/firebase/schema/reconciliations";
import {
  makeReconciliation,
  makeSaveReconciliationInput,
} from "@/lib/reconciliation/fixtures";

import { getReconciliation, saveReconciliation } from "./reconciliations";

const get = vi.fn();
const set = vi.fn();
const ref = vi.fn();

beforeEach(() => {
  ref.mockReturnValue({ get, set });
  set.mockResolvedValue(undefined);
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("getReconciliation", () => {
  it("reads the caller's record for the month", async () => {
    get.mockResolvedValue({ exists: () => false });
    await getReconciliation("uid-1", "2026-11");
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliations/2026-11");
  });

  it("returns undefined when the month was never saved", async () => {
    get.mockResolvedValue({ exists: () => false });
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
  });

  it("maps the stored record to a reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-10" });
    get.mockResolvedValue({
      exists: () => true,
      val: () => reconciliationToFirebase(reconciliation),
    });
    expect(await getReconciliation("uid-1", "2026-10")).toEqual(reconciliation);
  });
});

describe("getReconciliation with a malformed record", () => {
  it("reads it as never saved", async () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    get.mockResolvedValue({
      exists: () => true,
      val: () => ({ alreadyInvestedThisMonth: "not a number" }),
    });
    expect(await getReconciliation("uid-1", "2026-11")).toBeUndefined();
  });
});

describe("saveReconciliation", () => {
  it("writes to the caller's record for the month", async () => {
    await saveReconciliation(
      "uid-1",
      "2026-08",
      makeSaveReconciliationInput(),
      new Date("2026-08-31T09:00:00.000Z"),
    );
    expect(ref).toHaveBeenCalledWith("users/uid-1/reconciliations/2026-08");
  });

  it("replaces the record with the entries and save time", async () => {
    const reconciliation = makeReconciliation();
    await saveReconciliation(
      "uid-1",
      "2026-11",
      makeSaveReconciliationInput(),
      reconciliation.savedAt,
    );
    expect(set.mock.calls).toEqual([
      [reconciliationToFirebase(reconciliation)],
    ]);
  });

  it("returns the saved reconciliation", async () => {
    const reconciliation = makeReconciliation({ month: "2026-07" });
    expect(
      await saveReconciliation(
        "uid-1",
        "2026-07",
        makeSaveReconciliationInput(),
        reconciliation.savedAt,
      ),
    ).toEqual(reconciliation);
  });
});
