import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/server/auth/resolve-identity", () => ({
  resolveIdentity: vi.fn(),
}));
vi.mock("@/server/data/credit-cards", () => ({
  deleteCreditCard: vi.fn(),
  updateCreditCard: vi.fn(),
}));

import { DELETE, PATCH } from "@/app/api/credit-cards/[id]/route";
import { resolveIdentity } from "@/server/auth/resolve-identity";
import { deleteCreditCard, updateCreditCard } from "@/server/data/credit-cards";

function context(id: string) {
  return { params: Promise.resolve({ id }) };
}

function makeRequest(method: string, body?: string): NextRequest {
  return new NextRequest("http://localhost/api/credit-cards/rewards", {
    body,
    method,
  });
}

const rename = JSON.stringify({ name: "Travel card" });

beforeEach(() => {
  vi.mocked(resolveIdentity).mockResolvedValue({ uid: "uid-1" });
  vi.mocked(updateCreditCard).mockResolvedValue({
    id: "rewards",
    name: "Travel card",
  });
});

afterEach(() => {
  vi.clearAllMocks();
});

describe("PATCH /api/credit-cards/[id]", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await PATCH(
      makeRequest("PATCH", rename),
      context("rewards"),
    );
    expect(response.status).toBe(401);
  });

  it.each([
    ["an id that is not a legal key", "a/b", rename],
    ["malformed JSON", "rewards", "{"],
    ["a blank name", "rewards", JSON.stringify({ name: "" })],
  ])("rejects %s", async (_name, id, body) => {
    const response = await PATCH(makeRequest("PATCH", body), context(id));
    expect(response.status).toBe(400);
  });

  it("returns 404 for a card that does not exist", async () => {
    vi.mocked(updateCreditCard).mockResolvedValue(undefined);
    const response = await PATCH(makeRequest("PATCH", rename), context("gone"));
    expect(response.status).toBe(404);
  });

  it("renames the caller's card", async () => {
    await PATCH(makeRequest("PATCH", rename), context("rewards"));
    expect(updateCreditCard).toHaveBeenCalledExactlyOnceWith(
      "uid-1",
      "rewards",
      {
        name: "Travel card",
      },
    );
  });
});

describe("DELETE /api/credit-cards/[id]", () => {
  it("returns 401 without an identity", async () => {
    vi.mocked(resolveIdentity).mockResolvedValue(undefined);
    const response = await DELETE(makeRequest("DELETE"), context("rewards"));
    expect(response.status).toBe(401);
  });

  it("rejects an id that is not a legal key", async () => {
    const response = await DELETE(makeRequest("DELETE"), context("a/b"));
    expect(response.status).toBe(400);
  });

  it("deletes the caller's card", async () => {
    await DELETE(makeRequest("DELETE"), context("rewards"));
    expect(deleteCreditCard).toHaveBeenCalledExactlyOnceWith(
      "uid-1",
      "rewards",
    );
  });
});
