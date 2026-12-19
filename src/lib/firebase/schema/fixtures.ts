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

/**
 * What Realtime Database reads back after `value` is written to it. An
 * `undefined` field is dropped here, but a real write refuses it (#937), so a
 * spec using this doesn't prove that the value can be written. Nor does it
 * model a list with an empty item, which the database reads back as `null`.
 */
export function throughRtdb(value: unknown): unknown {
  return withoutEmpty(JSON.parse(JSON.stringify(value)));
}
