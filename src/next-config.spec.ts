import {
  PHASE_DEVELOPMENT_SERVER,
  PHASE_PRODUCTION_BUILD,
  PHASE_PRODUCTION_SERVER,
} from "next/constants";
import { describe, expect, it } from "vitest";

import { configForPhase } from "../next.config";

describe("configForPhase", () => {
  it("routes *.dev files under next dev", () => {
    expect(configForPhase(PHASE_DEVELOPMENT_SERVER).pageExtensions).toEqual(
      expect.arrayContaining(["dev.ts", "dev.tsx", "ts", "tsx"]),
    );
  });

  it.each([PHASE_PRODUCTION_BUILD, PHASE_PRODUCTION_SERVER])(
    "does not route *.dev files in %s",
    (phase) => {
      const extensions = configForPhase(phase).pageExtensions ?? [];
      expect(extensions.filter((ext) => ext.startsWith("dev."))).toEqual([]);
    },
  );
});
