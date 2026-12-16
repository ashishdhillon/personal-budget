import { describe, expect, it } from "vitest";

import { isOrderKey, orderKeyBetween } from "@/lib/ledgers/order-key";

function isBetween(key: string, before?: string, after?: string): boolean {
  return (
    isOrderKey(key) &&
    (before === undefined || key > before) &&
    (after === undefined || key < after)
  );
}

describe("isOrderKey", () => {
  it.each(["V", "0V", "z1", "aZ9"])("accepts %s", (key) => {
    expect(isOrderKey(key)).toBe(true);
  });

  it.each(["", "V0", "a-b", "V "])("rejects %j", (key) => {
    expect(isOrderKey(key)).toBe(false);
  });
});

describe("orderKeyBetween", () => {
  it("gives a key with both ends open", () => {
    expect(isOrderKey(orderKeyBetween())).toBe(true);
  });

  it.each([
    ["V", undefined],
    ["z", undefined],
    ["zzz", undefined],
    [undefined, "V"],
    [undefined, "1"],
    [undefined, "01"],
    ["1", "2"],
    ["V", "V1"],
    ["a", "b"],
    ["0V", "0W"],
    ["az", "b"],
  ])("puts a key between %s and %s", (before, after) => {
    expect(isBetween(orderKeyBetween(before, after), before, after)).toBe(true);
  });

  it("keeps appending after the last key in order", () => {
    const keys: string[] = [];
    for (let i = 0; i < 200; i++) keys.push(orderKeyBetween(keys.at(-1)));
    expect(keys).toEqual([...keys].sort());
  });

  it("keeps inserting between the same two keys in order", () => {
    let high = "W";
    const low = "V";
    for (let i = 0; i < 100; i++) {
      const next = orderKeyBetween(low, high);
      expect(isBetween(next, low, high)).toBe(true);
      high = next;
    }
  });

  it("throws when the lower key is not below the upper key", () => {
    expect(() => orderKeyBetween("b", "a")).toThrow();
  });

  it("throws on a key that is not an order key", () => {
    expect(() => orderKeyBetween("V0")).toThrow();
  });
});
