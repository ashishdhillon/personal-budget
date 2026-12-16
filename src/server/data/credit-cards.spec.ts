import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/firebase/admin", () => ({
  getAdminDatabase: vi.fn(),
}));

import { getAdminDatabase } from "@/lib/firebase/admin";
import {
  createCreditCard,
  deleteCreditCard,
  listCreditCards,
  updateCreditCard,
} from "@/server/data/credit-cards";

const get = vi.fn();
const push = vi.fn();
const set = vi.fn();
const update = vi.fn();
const child = vi.fn();
const ref = vi.fn();

beforeEach(() => {
  child.mockReturnValue({ get, push, update });
  ref.mockReturnValue({ child, update });
  push.mockReturnValue({ key: "new-card", set });
  vi.mocked(getAdminDatabase).mockReturnValue({ ref } as never);
});

afterEach(() => {
  vi.clearAllMocks();
});

function stored(value: unknown) {
  get.mockResolvedValue({ exists: () => value !== null, val: () => value });
}

describe("listCreditCards", () => {
  it("returns no cards when none are stored", async () => {
    stored(null);
    expect(await listCreditCards("uid-1")).toEqual([]);
  });

  it("returns the stored cards with their ids", async () => {
    stored({ visa: { name: "Visa" } });
    expect(await listCreditCards("uid-1")).toEqual([
      { id: "visa", name: "Visa" },
    ]);
  });

  it("reads the caller's own data", async () => {
    stored(null);
    await listCreditCards("uid-7");
    expect(ref).toHaveBeenCalledWith("users/uid-7");
  });
});

describe("createCreditCard", () => {
  it("stores the card", async () => {
    await createCreditCard("uid-1", { name: "Visa" });
    expect(set).toHaveBeenCalledExactlyOnceWith({ name: "Visa" });
  });

  it("returns the card with its new id", async () => {
    expect(await createCreditCard("uid-1", { name: "Visa" })).toEqual({
      id: "new-card",
      name: "Visa",
    });
  });
});

describe("updateCreditCard", () => {
  it("renames the card", async () => {
    stored({ name: "Visa" });
    await updateCreditCard("uid-1", "visa", { name: "Travel card" });
    expect(update).toHaveBeenCalledExactlyOnceWith({ name: "Travel card" });
  });

  it("does not create a card that does not exist", async () => {
    stored(null);
    await updateCreditCard("uid-1", "gone", { name: "Travel card" });
    expect(update).not.toHaveBeenCalled();
  });

  it("returns undefined for a card that does not exist", async () => {
    stored(null);
    expect(
      await updateCreditCard("uid-1", "gone", { name: "Travel card" }),
    ).toBeUndefined();
  });
});

describe("deleteCreditCard", () => {
  it("removes the card and moves only its expenses to Short-term", async () => {
    stored({
      gym: { cardId: "store", type: "not-set-aside" },
      rent: { type: "statement-balance" },
      streaming: { cardId: "visa", type: "not-set-aside" },
    });
    await deleteCreditCard("uid-1", "visa");
    expect(update).toHaveBeenCalledExactlyOnceWith({
      "creditCards/visa": null,
      "reconciliationExpenses/streaming/cardId": null,
      "reconciliationExpenses/streaming/type": "statement-balance",
    });
  });

  it("removes the card when there are no expenses", async () => {
    stored(null);
    await deleteCreditCard("uid-1", "visa");
    expect(update).toHaveBeenCalledExactlyOnceWith({
      "creditCards/visa": null,
    });
  });
});
