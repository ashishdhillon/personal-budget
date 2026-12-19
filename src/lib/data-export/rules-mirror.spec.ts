import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { MIRRORED_RULE_PATHS } from "@/lib/data-export/parse";

// A restore writes through the Admin SDK, which skips the security rules, so
// the parser checks each `.validate` under `users/$uid` itself. This fails
// when the rules gain a `.validate`, or a nested `.write`, that it doesn't
// mirror, before a restore could store data the rules would refuse.

function rulePaths(node: unknown, path: string[]): string[] {
  if (typeof node !== "object" || node === null) {
    return [];
  }
  return Object.entries(node).flatMap(([key, child]) =>
    key === ".validate" || (key === ".write" && path.length > 0)
      ? [[...path, key].join("/")]
      : key.startsWith(".")
        ? []
        : rulePaths(child, [...path, key]),
  );
}

function readRules(): unknown {
  const text = readFileSync(
    join(process.cwd(), "firebase/database.rules.json"),
    "utf8",
  );
  // The Firebase CLI allows whole-line // comments in the rules file.
  return JSON.parse(text.replace(/^\s*\/\/.*$/gm, ""));
}

describe("restore's copy of the database rules", () => {
  it("checks every rule below a user's tree", () => {
    const rules = readRules() as { rules: { users: { $uid: unknown } } };
    expect(rulePaths(rules.rules.users.$uid, []).sort()).toEqual(
      MIRRORED_RULE_PATHS.map((path) => `${path}/.validate`).sort(),
    );
  });

  // The parser checks this rule's regex with isIsoMonth; changing the rule
  // fails here until the parser is changed to match.
  it("checks reconciliation months against the rule as written", () => {
    const rules = readRules() as {
      rules: {
        users: {
          $uid: { reconciliations: { $month: { ".validate": string } } };
        };
      };
    };
    expect(rules.rules.users.$uid.reconciliations.$month[".validate"]).toBe(
      "$month.matches(/^[0-9]{4}-(0[1-9]|1[0-2])$/)",
    );
  });
});
