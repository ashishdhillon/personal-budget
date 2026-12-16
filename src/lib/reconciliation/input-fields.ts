import type {
  CardBalances,
  Reconciliation,
} from "@/lib/firebase/schema/reconciliations";
import type { ReconciliationPatch } from "@/lib/reconciliation/reconciliation-patch";

/**
 * One reconciliation input, named by its path under the month's record:
 * `accountBalances/{id}`, `expenseAmounts/{id}`, `holdingBalances/{id}`,
 * `cardBalances/{id}/{statementBalance|totalBalance}` or
 * `alreadyInvestedThisMonth`. Inputs save one field at a time, so each is
 * tracked by this key.
 */
export type InputFieldKey = string;

export type AmountGroup =
  "accountBalances" | "expenseAmounts" | "holdingBalances";

export type CardBalanceField = keyof CardBalances;

export const ALREADY_INVESTED_KEY: InputFieldKey = "alreadyInvestedThisMonth";

export function amountKey(group: AmountGroup, id: string): InputFieldKey {
  return `${group}/${id}`;
}

export function cardBalanceKey(
  cardId: string,
  field: CardBalanceField,
): InputFieldKey {
  return `cardBalances/${cardId}/${field}`;
}

/** A value per input; `undefined` is a blank (cleared) input. */
export type InputValues = Record<InputFieldKey, number | undefined>;

/** The inputs as a PATCH body, a blank input clearing its stored value. */
export function toPatch(values: InputValues): ReconciliationPatch {
  const patch: ReconciliationPatch = {};
  for (const [key, value] of Object.entries(values)) {
    const stored = value ?? null;
    const [group, id, field] = key.split("/");
    if (group === "alreadyInvestedThisMonth") {
      patch.alreadyInvestedThisMonth = stored;
    } else if (group === "cardBalances" && id && field) {
      patch.cardBalances = {
        ...patch.cardBalances,
        [id]: { ...patch.cardBalances?.[id], [field]: stored },
      };
    } else if (
      (group === "accountBalances" ||
        group === "expenseAmounts" ||
        group === "holdingBalances") &&
      id
    ) {
      patch[group] = { ...patch[group], [id]: stored };
    }
  }
  return patch;
}

/** The values shown in the inputs: stored ones, overlaid with `edits`. */
export interface ShownInputs {
  accountBalances: Record<string, number | undefined>;
  alreadyInvested: number | undefined;
  cardBalances: Record<string, CardBalances | undefined>;
  expenseAmounts: Record<string, number | undefined>;
  holdingBalances: Record<string, number | undefined>;
}

/**
 * The stored inputs (`undefined` if none) with each edit not yet stored laid
 * over them. A cleared edit shows as blank.
 */
export function shownInputs(
  stored: Reconciliation | undefined,
  edits: InputValues,
): ShownInputs {
  const shown: ShownInputs = {
    accountBalances: { ...stored?.accountBalances },
    alreadyInvested: stored?.alreadyInvestedThisMonth,
    cardBalances: { ...stored?.cardBalances },
    expenseAmounts: { ...stored?.expenseAmounts },
    holdingBalances: { ...stored?.holdingBalances },
  };
  for (const [key, value] of Object.entries(edits)) {
    const [group, id, field] = key.split("/");
    if (group === "alreadyInvestedThisMonth") {
      shown.alreadyInvested = value;
    } else if (group === "cardBalances" && id && field) {
      shown.cardBalances[id] = { ...shown.cardBalances[id], [field]: value };
    } else if (
      (group === "accountBalances" ||
        group === "expenseAmounts" ||
        group === "holdingBalances") &&
      id
    ) {
      shown[group][id] = value;
    }
  }
  return shown;
}
