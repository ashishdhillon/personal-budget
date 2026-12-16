import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createCreditCard,
  deleteCreditCard,
  getCreditCards,
  updateCreditCard,
} from "@/services/credit-cards";

const fetchMock = vi.fn();
vi.stubGlobal("fetch", fetchMock);

afterEach(() => {
  vi.clearAllMocks();
});

const headers = { "Content-Type": "application/json" };

describe("credit card service", () => {
  it("returns the cards", async () => {
    const creditCards = [{ id: "rewards", name: "Rewards Card" }];
    fetchMock.mockResolvedValue(new Response(JSON.stringify({ creditCards })));
    expect(await getCreditCards()).toEqual(creditCards);
  });

  it("throws on a failed response", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 500 }));
    await expect(getCreditCards()).rejects.toThrow("500");
  });

  it("posts a new card", async () => {
    fetchMock.mockResolvedValue(new Response("{}", { status: 201 }));
    await createCreditCard({ name: "Rewards Card" });
    expect(fetchMock).toHaveBeenCalledWith("/api/credit-cards", {
      body: JSON.stringify({ name: "Rewards Card" }),
      headers,
      method: "POST",
    });
  });

  it("patches a renamed card", async () => {
    fetchMock.mockResolvedValue(new Response("{}"));
    await updateCreditCard("rewards", { name: "Travel card" });
    expect(fetchMock).toHaveBeenCalledWith("/api/credit-cards/rewards", {
      body: JSON.stringify({ name: "Travel card" }),
      headers,
      method: "PATCH",
    });
  });

  it("deletes a card", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }));
    await deleteCreditCard("rewards");
    expect(fetchMock).toHaveBeenCalledWith("/api/credit-cards/rewards", {
      method: "DELETE",
    });
  });
});
