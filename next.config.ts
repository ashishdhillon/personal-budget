import { withSentryConfig } from "@sentry/nextjs/config";
import type { NextConfig } from "next";
import { PHASE_DEVELOPMENT_SERVER } from "next/constants";

import { makeSentryBuildOptions } from "./src/lib/sentry-build-options";

const nextConfig: NextConfig = {
  // Never emit browser-side source maps to the public output directory.
  // withSentryConfig generates and uploads them internally, then deletes them.
  productionBrowserSourceMaps: false,
  reactCompiler: true,
  // Bundle firebase-admin instead of loading it as a runtime external (Next
  // externalises it by default). As an external, its jwks-rsa dependency
  // require()s the ESM-only jose at runtime, which fails with ERR_REQUIRE_ESM
  // in the Vercel function runtime and 500s every route that touches
  // firebase-admin/auth (#515).
  transpilePackages: ["firebase-admin"],
};

// Files named `page.dev.tsx` or `route.dev.ts` are routes only under `next dev`.
// `next build` never sees them as routes, so nothing they import is bundled.
const DEV_ONLY_PAGE_EXTENSIONS = ["dev.tsx", "dev.ts"];
const PAGE_EXTENSIONS = ["tsx", "ts", "jsx", "js"];

export function configForPhase(phase: string): NextConfig {
  return phase === PHASE_DEVELOPMENT_SERVER
    ? {
        ...nextConfig,
        pageExtensions: [...DEV_ONLY_PAGE_EXTENSIONS, ...PAGE_EXTENSIONS],
      }
    : nextConfig;
}

export default withSentryConfig(configForPhase, makeSentryBuildOptions());
