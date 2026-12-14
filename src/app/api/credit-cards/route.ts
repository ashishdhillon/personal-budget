import { NextResponse } from "next/server";

import { creditCardInputSchema } from "@/lib/credit-cards/schema";
import { createCreditCard, listCreditCards } from "@/server/data/credit-cards";
import { withIdentity } from "@/server/http/with-identity";

/** `GET /api/credit-cards` — the user's credit cards. */
export const GET = withIdentity(async (uid) => {
  const creditCards = await listCreditCards(uid);
  return NextResponse.json({ creditCards });
});

/** `POST /api/credit-cards` — adds a credit card. */
export const POST = withIdentity(async (uid, request) => {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const parsed = creditCardInputSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: parsed.error.issues }, { status: 400 });
  }

  const creditCard = await createCreditCard(uid, parsed.data);
  return NextResponse.json({ creditCard }, { status: 201 });
});
