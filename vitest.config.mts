import babel from "@rolldown/plugin-babel";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { reactCompilerPreset } from "@vitejs/plugin-react";
import { playwright } from "@vitest/browser-playwright";
import { defineConfig } from "vitest/config";
import path from "path";

// Run React code under test through the same React Compiler transform that
// `reactCompiler: true` applies in the Next.js build. @babel/core stays on 7.x:
// babel-plugin-react-compiler 1.0 bails on Babel 8's AST for destructured
// prop defaults, silently skipping those components (react/react#37406).
const reactCompiler = babel({ presets: [reactCompilerPreset()] });

// The headless projects run in `vmForks`: each worker process is reused across
// files, keeping its loaded modules and compile caches, and each file still gets
// a fresh VM context with its own module graph, `vi.mock` registry and
// happy-dom window. The default `forks` pool spawned a new process for every
// file, which cost over a minute of CI time (#785). Files in one worker do share
// the host `process`, so a spec that changes `process.env` must restore it.
// VM contexts are kept until a worker reaches `vmMemoryLimit`, so a growing
// suite may need that raised. `isolate: false` was faster too but let module
// mocks leak between files, failing dozens of tests. `vmThreads` is as fast,
// but setting `process.env.TZ` has no effect in a worker thread, so the
// timezone specs would silently test only the machine's own timezone.
const headlessPool = "vmForks";

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: "node",
          pool: headlessPool,
          environment: "node",
          include: [
            "eslint-rules/**/*.spec.ts",
            "scripts/**/*.spec.ts",
            "src/**/*.spec.ts",
          ],
          exclude: ["src/hooks/**/*.spec.ts"],
        },
        resolve: {
          alias: { "@": path.resolve(import.meta.dirname, "./src") },
        },
      },
      {
        plugins: [reactCompiler],
        test: {
          name: "hooks",
          pool: headlessPool,
          environment: "happy-dom",
          include: ["src/hooks/**/*.spec.ts"],
        },
        resolve: {
          alias: { "@": path.resolve(import.meta.dirname, "./src") },
        },
      },
      {
        plugins: [reactCompiler],
        test: {
          name: "components",
          pool: headlessPool,
          environment: "happy-dom",
          include: ["src/**/*.spec.tsx"],
        },
        resolve: {
          alias: { "@": path.resolve(import.meta.dirname, "./src") },
        },
      },
      {
        plugins: [storybookTest()],
        test: {
          name: "storybook",
          browser: {
            enabled: true,
            headless: true,
            provider: playwright(),
            instances: [{ browser: "chromium" }],
          },
          setupFiles: ["@storybook/addon-vitest/internal/setup-file"],
        },
      },
    ],
  },
});
