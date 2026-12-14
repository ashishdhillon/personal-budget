import { NextResponse } from "next/server";

import {
  creditCardIdSchema,
  creditCardInputSchema,
} from "@/lib/credit-cards/schema";
import { deleteCreditCard, updateCreditCard } from "@/server/data/credit-cards";
import { withIdentity } from "@/server/http/with-identity";

interface CreditCardRouteContext {
  params: Promise<{ id: string }>;
}

function invalidId() {
  return NextResponse.json(
    { error: "Invalid credit card id" },
    { status: 400 },
  );
}

/** `PATCH /api/credit-cards/{id}` — renames the card. */
export const PATCH = withIdentity<CreditCardRouteContext>(
  async (uid, request, { params }) => {
    const { id } = await params;
    if (!creditCardIdSchema.safeParse(id).success) {
      return invalidId();
    }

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

    const creditCard = await updateCreditCard(uid, id, parsed.data);
    if (!creditCard) {
      return NextResponse.json(
        { error: "Credit card not found" },
        { status: 404 },
      );
    }
    return NextResponse.json({ creditCard });
  },
);

/** `DELETE /api/credit-cards/{id}` — deletes it and unlinks its expenses. */
export const DELETE = withIdentity<CreditCardRouteContext>(
  async (uid, _request, { params }) => {
    const { id } = await params;
    if (!creditCardIdSchema.safeParse(id).success) {
      return invalidId();
    }
    await deleteCreditCard(uid, id);
    return new NextResponse(null, { status: 204 });
  },
);
