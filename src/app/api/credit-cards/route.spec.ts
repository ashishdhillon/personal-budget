import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/credit-cards", () => ({
  createCreditCard: vi.fn(),
  listCreditCards: vi.fn(),
}));

import { GET, POST } from "@/app/api/credit-cards/route";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { createCreditCard, listCreditCards } from "@/server/data/credit-cards";

const URL = "http://localhost/api/credit-cards";
const rewards = { id: "rewards", name: "Rewards Card" };

function postRequest(body: string): NextRequest {
  return new NextRequest(URL, { body, method: "POST" });
}

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(createCreditCard).mockResolvedValue(rewards);
  vi.mocked(listCreditCards).mockResolvedValue([rewards]);
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("GET /api/credit-cards", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await GET(new NextRequest(URL), undefined);
    expect(response.status).toBe(401);
  });

  it("returns the caller's cards", async () => {
    const response = await GET(new NextRequest(URL), undefined);
    expect(await response.json()).toEqual({ creditCards: [rewards] });
  });
});

describe("POST /api/credit-cards", () => {
  it.each([
    ["malformed JSON", "{"],
    ["a blank name", JSON.stringify({ name: "  " })],
  ])("rejects %s", async (_name, body) => {
    const response = await POST(postRequest(body), undefined);
    expect(response.status).toBe(400);
  });

  it("adds the card for the caller", async () => {
    await POST(
      postRequest(JSON.stringify({ name: " Rewards Card " })),
      undefined,
    );
    expect(createCreditCard).toHaveBeenCalledExactlyOnceWith("uid-1", {
      name: "Rewards Card",
    });
  });

  it("returns 201 with the new card", async () => {
    const response = await POST(
      postRequest(JSON.stringify({ name: "Rewards Card" })),
      undefined,
    );
    expect([response.status, await response.json()]).toEqual([
      201,
      { creditCard: rewards },
    ]);
  });
});
