import "./rule-tester.ts";

import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { RuleTester } from "@typescript-eslint/rule-tester";

import { componentFolder } from "./component-folder.ts";

// The rule reads the folder around the linted file, so each case lints a path
// in a scratch tree built here. No type information is needed.
const ruleTester = new RuleTester();
const root = mkdtempSync(path.join(tmpdir(), "component-folder-"));

function touch(...files: string[]): void {
  for (const file of files) {
    mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
    writeFileSync(path.join(root, file), "");
  }
}

touch(
  "goals/Complete/Complete.tsx",
  "goals/Complete/CompleteView.tsx",
  "goals/Listed.tsx",
);

const code = "export const value = 1;";
const options = [{ allowlist: ["goals/Listed.tsx"], root }] as const;

ruleTester.run("component-folder", componentFolder, {
  valid: [
    {
      code,
      filename: path.join(root, "goals/Complete/Complete.tsx"),
      options,
    },
    {
      // The component's own View, inside its folder.
      code,
      filename: path.join(root, "goals/Complete/CompleteView.tsx"),
      options,
    },
    {
      code,
      filename: path.join(root, "goals/Listed.tsx"),
      options,
    },
  ],
  invalid: [
    {
      code,
      filename: path.join(root, "goals/NewCard.tsx"),
      options,
      errors: [
        {
          messageId: "flat",
          data: { name: "NewCard", target: "goals/NewCard/NewCard.tsx" },
        },
      ],
    },
    {
      // A View beside a flat component is not inside a component folder.
      code,
      filename: path.join(root, "goals/ListedView.tsx"),
      options,
      errors: [{ messageId: "flat" }],
    },
    {
      // Directly in src/components, outside any domain folder.
      code,
      filename: path.join(root, "Loose.tsx"),
      options,
      errors: [
        {
          messageId: "flat",
          data: { name: "Loose", target: "Loose/Loose.tsx" },
        },
      ],
    },
  ],
});
