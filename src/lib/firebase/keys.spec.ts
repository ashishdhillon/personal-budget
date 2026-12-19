import { describe, expect, it } from "vitest";

import { isStorableKey } from "@/lib/firebase/keys";

describe("isStorableKey", () => {
  it.each(["ledger-1", "2026-12", "café", "\u{1F600}"])(
    "accepts a key the database can store: %j",
    (key) => {
      expect(isStorableKey(key)).toBe(true);
    },
  );

  it.each([".", "#", "$", "[", "]", "/"])(
    "refuses a key containing %j",
    (character) => {
      expect(isStorableKey(`a${character}b`)).toBe(false);
    },
  );

  it.each(["a\u0000b", "a\u001fb", "a\u007fb"])(
    "refuses a key with a control character: %j",
    (key) => {
      expect(isStorableKey(key)).toBe(false);
    },
  );

  it("refuses an empty key", () => {
    expect(isStorableKey("")).toBe(false);
  });

  it("refuses __proto__, which JavaScript drops from an object", () => {
    expect(isStorableKey("__proto__")).toBe(false);
  });

  it("refuses half of a surrogate pair on its own", () => {
    expect(isStorableKey("a\ud800b")).toBe(false);
  });

  it("accepts a key of exactly 768 bytes", () => {
    expect(isStorableKey("é".repeat(384))).toBe(true);
  });

  it("refuses a key over 768 bytes, counted in UTF-8", () => {
    expect(isStorableKey(`${"é".repeat(384)}a`)).toBe(false);
  });
});
