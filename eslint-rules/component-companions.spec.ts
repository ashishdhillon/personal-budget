import "./rule-tester.ts";

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { RuleTester } from "@typescript-eslint/rule-tester";

import { componentCompanions } from "./component-companions.ts";

// The rule reads the folder around the linted file, so each case lints a path
// in a scratch tree built here. No type information is needed.
const ruleTester = new RuleTester();
const root = mkdtempSync(path.join(tmpdir(), "component-companions-"));

function touch(...files: string[]): void {
  for (const file of files) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), "");
  }
}

touch(
  "goals/Complete/Complete.tsx",
  "goals/Complete/Complete.spec.tsx",
  "goals/Complete/Complete.stories.tsx",
  "goals/Complete/CompleteView.tsx",
  "goals/Complete/index.ts",
  "goals/SplitTests/SplitTests.tsx",
  "goals/SplitTests/SplitTests-tests/view.spec.tsx",
  "goals/SplitTests/SplitTests.stories.tsx",
  "goals/SplitTests/index.ts",
  "goals/Bare/Bare.tsx",
  "goals/Partial/Partial.tsx",
  "goals/Partial/Partial.stories.tsx",
  "goals/Partial/index.ts",
);

const code = "export const value = 1;";

ruleTester.run("component-companions", componentCompanions, {
  valid: [
    { code, filename: path.join(root, "goals/Complete/Complete.tsx") },
    {
      // A split spec folder stands in for the single spec file.
      code,
      filename: path.join(root, "goals/SplitTests/SplitTests.tsx"),
    },
    {
      // A component's part has no companions of its own.
      code,
      filename: path.join(root, "goals/Complete/CompleteView.tsx"),
    },
    {
      // Outside a component folder: local/component-folder's concern.
      code,
      filename: path.join(root, "goals/Flat.tsx"),
    },
  ],
  invalid: [
    {
      code,
      filename: path.join(root, "goals/Bare/Bare.tsx"),
      errors: [
        {
          messageId: "missing",
          data: {
            name: "Bare",
            missing:
              "index.ts, Bare.stories.tsx, Bare.spec.tsx (or Bare-tests/)",
          },
        },
      ],
    },
    {
      code,
      filename: path.join(root, "goals/Partial/Partial.tsx"),
      errors: [
        {
          messageId: "missing",
          data: {
            name: "Partial",
            missing: "Partial.spec.tsx (or Partial-tests/)",
          },
        },
      ],
    },
  ],
});
