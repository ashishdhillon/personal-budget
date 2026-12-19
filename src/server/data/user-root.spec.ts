import { describe, expect, it } from "vitest";

import { userRootPath } from "@/server/data/user-root";

describe("userRootPath", () => {
  it("addresses the user's own tree", () => {
    expect(userRootPath("uid-1")).toBe("users/uid-1");
  });

  it("refuses an empty uid, which would address every user", () => {
    expect(() => userRootPath("")).toThrow();
  });

  it.each(["a/b", "a.b", "a#b", "a$b", "a[b", "a]b"])(
    "refuses a uid with a path or key character: %s",
    (uid) => {
      expect(() => userRootPath(uid)).toThrow();
    },
  );
});
