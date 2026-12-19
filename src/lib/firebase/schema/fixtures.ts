// Realtime Database drops every null and every empty list or object.
function withoutEmpty(value: unknown): unknown {
  if (value === null) return undefined;
  if (Array.isArray(value)) {
    const items = value.map(withoutEmpty).filter((v) => v !== undefined);
    return items.length === 0 ? undefined : items;
  }
  if (typeof value === "object") {
    const entries = Object.entries(value)
      .map(([key, v]) => [key, withoutEmpty(v)] as const)
      .filter(([, v]) => v !== undefined);
    return entries.length === 0 ? undefined : Object.fromEntries(entries);
  }
  return value;
}

// A real write refuses the whole value when any field in it is `undefined`.
function assertNoUndefined(value: unknown, path: string): void {
  if (value === undefined) {
    throw new Error(`Realtime Database refuses undefined, at ${path}`);
  }
  if (typeof value !== "object" || value === null) return;
  for (const [key, child] of Object.entries(value)) {
    assertNoUndefined(child, `${path}/${key}`);
  }
}

/**
 * What Realtime Database reads back after `value` is written to it. Throws on
 * an `undefined` field, as a real write does. It doesn't model a list with an
 * empty item, which the database reads back as `null`.
 */
export function throughRtdb(value: unknown): unknown {
  assertNoUndefined(value, "value");
  return withoutEmpty(JSON.parse(JSON.stringify(value)));
}
