import { z } from "zod";

import { calendarDaySchema } from "@/lib/calendar-day";
import type { PriorSettings } from "@/lib/settings-history";

// A ledger's settings as recorded in its `priorSettings`. The database drops
// empty objects and nulls, so "no cash cap" is stored as `false` rather than
// as an absent field: an entry always has a value.
const FirebaseBudgetLedgerSettingsSchema = z.object({
  cashCap: z.union([z.number(), z.literal(false)]),
});

const FirebaseBudgetLedgerSchema = z.object({
  name: z.string(),
  // Optional: an absent (or null) cashCap is a valid "no cash cap" ledger — every
  // deposit stays cash, nothing is invested (e.g. an emergency fund). The domain
  // layer already treats `undefined` this way; the read schema must not drop it.
  cashCap: z.number().nullable().optional(),
  // Keyed by the calendar day each change took effect; see `cashCapOn`.
  priorSettings: z
    .record(calendarDaySchema, FirebaseBudgetLedgerSettingsSchema)
    .optional(),
});

export type FirebaseBudgetLedger = z.infer<typeof FirebaseBudgetLedgerSchema>;
export type FirebaseBudgetLedgerSettings = z.infer<
  typeof FirebaseBudgetLedgerSettingsSchema
>;

/** The ledger settings that change how its deposits settle. */
export interface BudgetLedgerSettings {
  cashCap: number | undefined;
}

export interface BudgetLedger extends BudgetLedgerSettings {
  id: string;
  name: string;
  /**
   * The settings in force before each change, keyed by the day of the
   * change; absent until a setting first changes. See `cashCapOn`.
   */
  priorSettings?: PriorSettings<BudgetLedgerSettings>;
}

export function budgetLedgerSettingsToFirebase(
  settings: BudgetLedgerSettings,
): FirebaseBudgetLedgerSettings {
  return { cashCap: settings.cashCap ?? false };
}

function firebaseToBudgetLedgerSettings(
  settings: FirebaseBudgetLedgerSettings,
): BudgetLedgerSettings {
  return {
    cashCap: settings.cashCap === false ? undefined : settings.cashCap,
  };
}

export function budgetLedgerToFirebase(
  ledger: Omit<BudgetLedger, "id">,
): FirebaseBudgetLedger {
  const priorSettings = Object.entries(ledger.priorSettings ?? {});
  return {
    name: ledger.name,
    cashCap: ledger.cashCap ?? null,
    ...(priorSettings.length > 0
      ? {
          priorSettings: Object.fromEntries(
            priorSettings.map(([day, settings]) => [
              day,
              budgetLedgerSettingsToFirebase(settings),
            ]),
          ),
        }
      : {}),
  };
}

export function firebaseToBudgetLedger(
  id: string,
  data: unknown,
): BudgetLedger {
  const parsed = FirebaseBudgetLedgerSchema.parse(data);
  return {
    id,
    name: parsed.name,
    cashCap: parsed.cashCap ?? undefined,
    ...(parsed.priorSettings !== undefined
      ? {
          priorSettings: Object.fromEntries(
            Object.entries(parsed.priorSettings).map(([day, settings]) => [
              day,
              firebaseToBudgetLedgerSettings(settings),
            ]),
          ),
        }
      : {}),
  };
}
