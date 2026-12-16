import { describe, expect, it } from "vitest";

import { testUserNameFromHost } from "@/lib/test-user/test-user-host";

describe("testUserNameFromHost", () => {
  it.each([
    ["walkthrough-1.localhost:3000", "walkthrough-1"],
    ["a.localhost", "a"],
    [`${"x".repeat(63)}.localhost:3000`, "x".repeat(63)],
  ])("reads the name from %s", (host, name) => {
    expect(testUserNameFromHost(host)).toBe(name);
  });

  it.each([
    null,
    "",
    "localhost",
    "localhost:3000",
    ".localhost",
    "a.b.localhost:3000",
    "-a.localhost",
    "a-.localhost",
    "a/b.localhost",
    "a_b.localhost",
    "A.localhost",
    `${"x".repeat(64)}.localhost`,
    "a.localhost.example.com",
    "a.localhost:3000\n",
    "a.localhost:port",
    "192.168.1.20:3000",
    "budget.reedmartz.com",
  ])("has no name for %j", (host) => {
    expect(testUserNameFromHost(host)).toBeUndefined();
  });
});
