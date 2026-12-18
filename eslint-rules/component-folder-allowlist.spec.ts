import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";

import { describe, expect, it } from "vitest";

import { componentFolderAllowlist } from "./component-folder-allowlist.ts";

const repoRoot = path.join(import.meta.dirname, "..");
const componentsDir = path.join(repoRoot, "src/components");
const inlineDisable =
  /eslint-disable[^\n]*local\/component-(?:companions|folder)/;

describe("componentFolderAllowlist", () => {
  it("lists only component files still at their flat path", () => {
    const gone = componentFolderAllowlist.filter(
      (entry) => !existsSync(path.join(repoRoot, entry)),
    );
    // A component that moved into its folder, or was deleted, leaves its
    // entry behind: delete it.
    expect(gone).toEqual([]);
  });

  it("is sorted with no duplicates", () => {
    const sorted = [...new Set(componentFolderAllowlist)].sort();
    expect(componentFolderAllowlist).toEqual(sorted);
  });

  it("is never bypassed by an inline disable", () => {
    // A disable comment would let a new component skip the folder layout
    // without an allowlist entry. Exceptions live in conventions.ts.
    const disabled = readdirSync(componentsDir, {
      encoding: "utf8",
      recursive: true,
    })
      .map((file) => path.join("src/components", file))
      .filter((file) => /\.tsx?$/.test(file))
      .filter((file) =>
        inlineDisable.test(readFileSync(path.join(repoRoot, file), "utf8")),
      );
    expect(disabled).toEqual([]);
  });
});
