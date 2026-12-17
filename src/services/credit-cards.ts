import type { CreditCardInput } from "@/lib/credit-cards/schema";
import type { CreditCard } from "@/lib/firebase/schema/credit-cards";
import { fetchApi } from "@/services/api-fetch";

/**
 * Client access to credit cards through `/api/credit-cards`. The user is
 * derived server-side from the session cookie.
 */

async function request(path: string, init?: RequestInit): Promise<Response> {
  const response = await fetchApi(`/api/credit-cards${path}`, init);
  if (!response.ok) {
    throw new Error(`Credit card request failed: ${String(response.status)}`);
  }
  return response;
}

function jsonInit(method: string, body: CreditCardInput): RequestInit {
  return {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method,
  };
}

function cardPath(id: string): string {
  return `/${encodeURIComponent(id)}`;
}

export async function getCreditCards(): Promise<CreditCard[]> {
  const response = await request("");
  const { creditCards } = (await response.json()) as {
    creditCards: CreditCard[];
  };
  return creditCards;
}

export async function createCreditCard(input: CreditCardInput): Promise<void> {
  await request("", jsonInit("POST", input));
}

export async function updateCreditCard(
  id: string,
  input: CreditCardInput,
): Promise<void> {
  await request(cardPath(id), jsonInit("PATCH", input));
}

/** Deletes the card; expenses charged to it move back to Short-term. */
export async function deleteCreditCard(id: string): Promise<void> {
  await request(cardPath(id), { method: "DELETE" });
}
