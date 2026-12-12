import { z } from "zod";

export enum Posture {
  Aggressive = "aggressive",
  Balanced = "balanced",
  Conservative = "conservative",
}

// The Firebase shape omits `id`; it is carried by the Firebase key
// (`users/{uid}/investmentAccounts/{accountId}`), mirroring reconciliationAccounts.
const FirebaseInvestmentAccountSchema = z.object({
  name: z.string(),
  currentPercent: z.number(),
  targetPercent: z.number(),
});

export type FirebaseInvestmentAccount = z.infer<
  typeof FirebaseInvestmentAccountSchema
>;

export interface InvestmentAccount {
  id: string;
  name: string;
  currentPercent: number;
  targetPercent: number;
}

export function investmentAccountToFirebase(
  account: Omit<InvestmentAccount, "id">,
): FirebaseInvestmentAccount {
  return {
    name: account.name,
    currentPercent: account.currentPercent,
    targetPercent: account.targetPercent,
  };
}

export function firebaseToInvestmentAccount(
  id: string,
  data: unknown,
): InvestmentAccount {
  const parsed = FirebaseInvestmentAccountSchema.parse(data);
  return {
    id,
    name: parsed.name,
    currentPercent: parsed.currentPercent,
    targetPercent: parsed.targetPercent,
  };
}
