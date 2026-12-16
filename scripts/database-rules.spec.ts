import { readFileSync } from "node:fs";
import { resolve } from "node:path";

import { afterEach, describe, expect, it, vi } from "vitest";

import {
  assertNoDrift,
  diffRules,
  parseArgs,
  parseRules,
  readDatabaseUrl,
  syncRules,
} from "./database-rules.mjs";

const DATABASE_URL = "https://example-rtdb.firebaseio.com";
const SOURCE = '// Owner only.\n{ "rules": { ".read": false } }';

function stubFetch(...responses: Response[]) {
  const fetchMock =
    vi.fn<(url: URL, init?: RequestInit) => Promise<Response>>();
  for (const response of responses) fetchMock.mockResolvedValueOnce(response);
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("parseRules", () => {
  it("drops line and block comments", () => {
    const source = '// a\n{ /* b\n c */ "rules": { ".read": false } // d\n}';
    expect(parseRules(source)).toEqual({ rules: { ".read": false } });
  });

  it("keeps comment markers that are inside a rule expression", () => {
    const rule = 'newData.val().matches(/^https:\\/\\//) && "/* x */" != "//"';
    const source = JSON.stringify({ rules: { ".validate": rule } });
    expect(parseRules(source)).toEqual({ rules: { ".validate": rule } });
  });
});

describe("diffRules", () => {
  it("ignores key order", () => {
    const expected = { rules: { ".read": false, ".write": true } };
    const live = { rules: { ".write": true, ".read": false } };
    expect(diffRules(expected, live)).toEqual([]);
  });

  it("reports changed, missing and extra rules by path", () => {
    const expected = { rules: { ".read": false, users: { ".write": "a" } } };
    const live = { rules: { ".read": true, extra: { ".read": true } } };
    expect(diffRules(expected, live)).toEqual([
      "/rules/.read",
      "/rules/extra",
      "/rules/users",
    ]);
  });
});

describe("assertNoDrift", () => {
  it("passes when nothing differs", () => {
    expect(() => {
      assertNoDrift("staging", []);
    }).not.toThrow();
  });

  it("fails naming each drifted path", () => {
    expect(() => {
      assertNoDrift("staging", ["/rules/.read", "/rules/users"]);
    }).toThrow(
      "staging rules differ from firebase/database.rules.json at:\n" +
        "  /rules/.read\n  /rules/users",
    );
  });
});

describe("readDatabaseUrl", () => {
  it.each([
    ["staging", "personal-budget-staging-a99af"],
    ["production", "personal-budget-7d028"],
  ])("reads the %s project's database URL", (environment, project) => {
    const config = readFileSync(
      resolve(import.meta.dirname, `../deployment/${environment}.yml`),
      "utf8",
    );
    expect(readDatabaseUrl(config)).toBe(
      `https://${project}-default-rtdb.firebaseio.com`,
    );
  });

  it("throws when the config has no database URL", () => {
    expect(() => readDatabaseUrl("variables:\n")).toThrow(
      "FIREBASE_DATABASE_URL",
    );
  });
});

describe("parseArgs", () => {
  it("accepts an action and an environment", () => {
    expect(parseArgs(["deploy", "--env=production"])).toEqual({
      action: "deploy",
      environment: "production",
    });
  });

  it.each([
    [["deploy"]],
    [["deploy", "--env=preview"]],
    [["destroy", "--env=staging"]],
    [["check", "--env=staging", "extra"]],
  ])("rejects %j", (argv) => {
    expect(() => parseArgs(argv)).toThrow("Usage");
  });
});

describe("syncRules", () => {
  const options = { databaseUrl: DATABASE_URL, source: SOURCE, token: "token" };

  it("returns the drifted paths on check", async () => {
    stubFetch(Response.json({ rules: { ".read": true } }));
    const drift = await syncRules({ ...options, action: "check" });
    expect(drift).toEqual(["/rules/.read"]);
  });

  it("only reads the live rules, as strict JSON, on check", async () => {
    const fetchMock = stubFetch(Response.json({ rules: { ".read": false } }));
    await syncRules({ ...options, action: "check" });
    expect(
      fetchMock.mock.calls.map(([url, init]) => [
        init?.method ?? "GET",
        url.href,
      ]),
    ).toEqual([["GET", `${DATABASE_URL}/.settings/rules.json?format=strict`]]);
  });

  it("uploads the source unchanged on deploy", async () => {
    const fetchMock = stubFetch(
      Response.json({ status: "ok" }),
      Response.json({ rules: { ".read": false } }),
    );
    await syncRules({ ...options, action: "deploy" });
    const [url, init] = fetchMock.mock.calls[0] ?? [];
    expect({ url: url?.href, ...init }).toMatchObject({
      url: `${DATABASE_URL}/.settings/rules.json`,
      method: "PUT",
      body: SOURCE,
      headers: { Authorization: "Bearer token" },
    });
  });

  it("returns drift when the rules read back after a deploy differ", async () => {
    stubFetch(
      Response.json({ status: "ok" }),
      Response.json({ rules: { ".read": true } }),
    );
    const drift = await syncRules({ ...options, action: "deploy" });
    expect(drift).toEqual(["/rules/.read"]);
  });

  it("reports Firebase's error when the rules are rejected", async () => {
    stubFetch(Response.json({ error: "Line 2: bad rule" }, { status: 400 }));
    await expect(syncRules({ ...options, action: "deploy" })).rejects.toThrow(
      "Line 2: bad rule",
    );
  });
});
