import { TARGET_FLOAT_FIELD_COPY } from "@/components/accounts/TargetFloatField.copy";
import { ReconciliationAccountTier } from "@/lib/firebase/schema/reconciliation-accounts";
import { CASH_TIERS } from "@/lib/reconciliation/cash-tiers";

const AMOUNT = /^(\d+\.?\d*|\.\d+)$/;

export interface ParsedTargetFloat {
  error?: string;
  value?: number;
}

/**
 * Reads a typed target float. Short-term and Reserve accounts need one, which
 * can be 0. It is optional for Long-term, and other types have none.
 */
export function parseTargetFloat(
  text: string,
  tier: ReconciliationAccountTier,
): ParsedTargetFloat {
  if (!CASH_TIERS.has(tier)) return {};
  const trimmed = text.trim();
  if (trimmed === "") {
    return tier === ReconciliationAccountTier.LongTerm
      ? {}
      : { error: TARGET_FLOAT_FIELD_COPY.requiredError };
  }
  return AMOUNT.test(trimmed)
    ? { value: Number(trimmed) }
    : { error: TARGET_FLOAT_FIELD_COPY.invalidError };
}
