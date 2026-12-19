import type { SentryBuildOptions } from "@sentry/nextjs/config";

/**
 * Returns the Sentry build-time options for withSentryConfig.
 *
 * Extracted as a pure function so these settings can be imported and
 * validated in tests without executing a Next.js build.
 */
export function makeSentryBuildOptions(): SentryBuildOptions {
  return {
    silent: true,

    sourcemaps: {
      // Delete every client source map from the build output, after the upload
      // step and even when nothing was uploaded, so none is ever served to the
      // browser. Leaving this unset would keep any map Sentry did not turn on.
      // Sentry turns them on itself when it has a token to upload them with, but
      // only while next.config.ts leaves `productionBrowserSourceMaps` unset (#924).
      delete: true,
    },

    /**
     * Log errors from any of Sentry's build steps (creating the release,
     * uploading source maps, deleting them) without failing the build.
     */
    errorHandler(err) {
      console.warn(
        "[sentry] release or source map step failed (non-fatal):",
        err.message,
      );
    },

    // Not the `webpack` options: this app builds with Turbopack, which ignores
    // most of them without a warning.
    bundleSizeOptimizations: { excludeDebugStatements: true },
  };
}
