import { vi } from "vitest";

import { getAdminDatabase } from "@/lib/firebase/admin";
import { listLedgerMonthFigures } from "@/server/data/ledger-figures";

/**
 * The fake database's values, keyed by path. Each spec must mock
 * `@/lib/firebase/admin` and `../ledger-figures` itself, since `vi.mock` is
 * hoisted only within a spec file.
 */
export const stored: Record<string, unknown> = {};

/** Empties the fake database and points the Admin SDK at it. */
export function resetFakeDatabase() {
  for (const key of Object.keys(stored)) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete stored[key];
  }
  const snapshotOf = (value: unknown) =>
    Promise.resolve({
      exists: () => value !== undefined,
      val: () => value ?? null,
    });
  const makeRef = (path: string) => ({
    child: (segment: string) => makeRef(`${path}/${segment}`),
    get: () => snapshotOf(stored[path]),
    // Only the holding-balance read queries, so keys are months.
    orderByKey: () => ({
      endAt: (last: string) => ({
        get: () => {
          const months = Object.entries(stored)
            .filter(([key]) => key.startsWith(`${path}/`))
            .map(([key, value]) => [key.slice(path.length + 1), value])
            .filter(([month]) => (month as string) <= last);
          return snapshotOf(
            months.length > 0 ? Object.fromEntries(months) : undefined,
          );
        },
      }),
    }),
  });
  vi.mocked(getAdminDatabase).mockReturnValue({
    ref: (path: string) => makeRef(path),
  } as never);
  vi.mocked(listLedgerMonthFigures).mockResolvedValue([]);
}
