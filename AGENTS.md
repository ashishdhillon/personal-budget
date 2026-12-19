# Code Standards

## Package Manager

- Always use `pnpm`. Never `npm` or `yarn`.

## Dependencies

- **Pin every `package.json` version specifier to a full `major.minor.patch`.** A range
  annotation (`^`, `~`) is allowed as a prefix, but the version after it must always be the
  complete three-part semver — `"^3.8.3"` or `"~3.8.3"`, never `"^3"` or `"^3.8"`. This holds
  for `dependencies`, `devDependencies`, and any other dependency block.
- The reason is dependency-update visibility. Dependabot preserves the existing constraint
  style when it bumps a package, so a full pin like `"^3.8.3" → "^3.9.0"` is recorded as a
  diff in `package.json` itself, not buried in `pnpm-lock.yaml` alone. A short pin like `"^3"`
  satisfies any 3.x release, so a minor/patch bump changes only the lockfile — the update
  becomes invisible in `package.json` and easy to miss in review (e.g. a Prettier minor bump
  that silently changes formatting). Full pins keep every bump explicit.
- The `package-pins` check enforces this rule across every `package.json`; it also enforces the
  stricter exact pin (no range annotation) for Prettier and its plugins. It runs in CI via the
  `rmartz/repo-hygiene-action` action (`.github/workflows/repo-hygiene.yml`, configured in
  `.repo-hygiene.yml`).

## GitHub Actions

- **Pin every external GitHub Action to a full commit SHA _and_ a full `major.minor.patch`
  version comment**: `uses: actions/checkout@<40-hex-sha> # v7.0.0`. A mutable tag (`@v7`) can be
  re-pointed at malicious code by a compromised maintainer or token; an immutable SHA cannot.
  The `# vMAJOR.MINOR.PATCH` comment is required, not cosmetic — Dependabot reads it to know the
  current version, and tracks partial comments (`# v7`, `# v7.0`) inconsistently, so a SHA with
  no or partial version comment is pinned but un-updatable. Local composite actions
  (`./.github/actions/*`) and `docker://` image refs are exempt — they are not mutable Git tags.
- The `action-pins` check enforces **both** the SHA pin and a full-semver version comment across
  every workflow and composite action. It runs in CI via the `rmartz/repo-hygiene-action` action
  (`.github/workflows/repo-hygiene.yml`). Dependabot's `github-actions` updater then bumps the SHA
  and the `# vX.Y.Z` comment together on new releases.

## Common Commands

```bash
pnpm dev              # Start dev server
pnpm build            # Production build
pnpm lint             # Lint
pnpm format           # Format
pnpm test             # Run tests with Vitest
pnpm tsc              # Type check
pnpm storybook        # Start Storybook dev server (port 6006)
pnpm build-storybook  # Build static Storybook
pnpm run env:validate # Validate deployment config files against schema
```

Local environment config (pulling `.env.local`, syncing values to Vercel) is
managed by the [`envctl`](https://github.com/rmartz/envctl) CLI, a personal global
tool rather than a project dependency. First-time local setup:

```bash
pnpm add -g @rmartz/envctl@latest   # install the CLI globally
pnpm add -g vercel@latest           # envctl delegates to the Vercel CLI on PATH
vercel login                        # authenticate the Vercel CLI
envctl config pull                  # write .env.local from Vercel's development target
```

The installs and login are once per machine. No `vercel link` is needed: the
repo commits its Vercel project link (`.vercel/project.json`), so every checkout
and worktree already resolves the budget project. `.env.local` is gitignored:
Claude Code worktrees copy it from the root checkout (via `.worktreeinclude`);
run `envctl config pull` in any other new worktree. Use `envctl config pull --env staging`
to pull the Preview values (as PR previews see them) instead, and `--force` to overwrite an existing
`.env.local`. There is no separate development Firebase project: the development
target points at the staging project (its public values come from
`deployment/staging.yml`), so local runs talk to the **staging** Firebase project
(`personal-budget-staging-a99af`).

To test the running app, open it at a `<name>.localhost` address of your own instead
of plain `localhost`: each one has its own passwordless staging test user. This needs the
values from `envctl config pull --env staging`
(see [Staging Test Accounts](docs/staging-test-accounts.md#local-test-users)).

`pnpm run env:validate` is the one env command in `package.json` (a local script
with no external dependency).

## Worktree Setup

After creating a git worktree (`git worktree add .git-worktrees/<name>`), run `pnpm install --frozen-lockfile` inside it before invoking any build, lint, format, type-check, or test commands. pnpm's `node-modules` linker creates per-directory `node_modules` trees; a fresh worktree has none. This step typically requires no network access when the global store is already populated, since only hardlinks are created — it takes a few seconds. To run the app locally the worktree needs the gitignored `.env.local`. Worktrees created by Claude Code copy it from the root checkout automatically (it is listed in `.worktreeinclude`). Otherwise, or if the root checkout has none, run `envctl config pull` (see [Common Commands](#common-commands)).

## Deployment Config

Public (non-secret) environment config lives in `deployment/{env}.yml` and is validated against `deployment/schema.yml`. Only `NEXT_PUBLIC_*` and explicitly allowlisted keys are permitted; patterns matching `*SECRET*`, `*_TOKEN*`, or `*PRIVATE_KEY*` are hard-denied.

- To validate config files against schema locally: `pnpm run env:validate` (also runs in the pre-commit hook and the CI `Validate Config` workflow).
- Sync config values to Vercel with `envctl config push` (preview with `--dry-run` first; it upserts and never deletes). Each `deployment/{env}.yml` maps to a Vercel target (`production` → Production, `staging` → Preview), and the Development target is populated implicitly from `staging.yml`. Only the default (`--env all`) or `--env development` updates Development — `--env staging` alone leaves it stale, so after editing `staging.yml` run plain `envctl config push`. `envctl` is local-only — not wired into CI. See [Common Commands](#common-commands) for pulling a local `.env.local`.
- Secret scanning (gitleaks) was provided by the shared deploy-scripts package and has been removed with it — there is currently **no** gitleaks scan locally or in CI. envctl does not provide secret scanning, so restoring it is still pending. Until then, take extra care not to commit secrets (`.gitleaks.toml` is retained for when scanning returns).

## Preventing Recurrence

Every piece of review feedback is two tasks: fix this instance, and stop the next one. The feedback may come from a person, the `/review` skill, a bot, or a CI failure. After the fix, climb this ladder and take the **highest rung that fits**. Settle on a lower rung only when every rung above it doesn't fit.

1. **Make it unrepresentable.** Change a type or API so the mistake doesn't compile. Examples: a union instead of a loose `string`, a required field, or one named module that owns the operation.
2. **Enable an existing lint rule.** Core ESLint, typescript-eslint or an installed plugin may already catch it. A `no-restricted-syntax` selector or a `no-restricted-imports` entry in `eslint-rules/restrictions.ts` covers most "never do X (here)" feedback in a few lines.
3. **Write a custom ESLint rule** in `eslint-rules/` (see [its AGENTS.md](eslint-rules/AGENTS.md)). **Strongly favored** whenever the pattern shows in the syntax tree or the types but no existing rule fits. A rule is usually well under 100 lines plus a `RuleTester` spec. It runs in the editor, in pre-commit and in CI, and when the fix is mechanical it fixes the code too. Don't settle for prose because a rule looks like effort.
4. **Add another automated check**, for what ESLint can't see (file layout, config files, cross-file invariants): a test that pins the behavior, a `scripts/` check, or a `repo-hygiene` check.
5. **Write it down.** Add or sharpen a directive in this file only for what needs judgment, such as naming quality, when to split a component, or test design. Prose is the last resort, because it only works when someone notices, every time.

A one-off slip that no reasonable rule would catch needs only the fix. Say so; don't force a rule.

When you add a rule or check:

- **Give the rule its own PR** unless it is small and its fixes touch only files the reviewed PR already changes; don't let a review grow a feature PR. If it can't be done now, open a `Tech Debt` issue with the rule ready to enable. Don't fall back to prose.
- **Fix every existing violation in the PR that enables the rule**, using the rule's auto-fix where it has one, so `pnpm lint` stays at zero warnings. If the violations are too many or too risky to fix in scope, open a `Tech Debt` issue with the rule ready to enable.
- **Scope exceptions in config** (`files` / `ignores` in `eslint-rules/conventions.ts`), not with blanket disables. Give a single justified exception `// eslint-disable-next-line <rule> -- <reason>`.
- **Point the prose at the rule** that now enforces it, and trim what the rule fully covers: the rule is the source of truth. Keep the parts it can't check.
- **Report the rung in your reply to the feedback**: the rule or check that now prevents it, or why none fits.

## TypeScript

- Strict mode throughout; `any` and `@ts-ignore` are blocked by ESLint (`strictTypeChecked`).
- Do not use `null` unless required for API compatibility or when explicitly distinguishing `null` from `undefined`. Prefer `undefined` for absent/optional values throughout the codebase.
- Prefer explicit `interface` names scoped to their component (e.g., `interface UserProfileCardProps` not `interface Props`). For component props, `local/component-props-interface` blocks inline object types and a bare `Props`; scoping the name to the component is by convention.
- `String()` on a value that may be `null`/`undefined` is blocked (`local/no-nullish-string-conversion`): it would produce the text "null" or "undefined". Handle the missing case first.
- Use `async/await`; `.then()` chains are blocked by ESLint (`no-restricted-syntax`).

## File Organization

- **Source files**: Keep under ~200 lines (split at ~240). Large files should be split by logical concern.
- **Test files**: Keep under ~300 lines (split at ~360). Use `.spec.ts` / `.spec.tsx` extension (not `.test.ts`; ESLint-enforced). When splitting, organize into a `{module}-tests/` directory with domain-specific files.
- **Hard caps are enforced by ESLint** (`max-lines` in `eslint.config.js`, run by the `Lint` CI job and `lint-staged`): 400 lines for source `*.{ts,tsx}`, 600 for `*.spec`/`*.test`/`*-tests/` files. These are 2× the recommended maxima above — a backstop, not the target. A file over its cap fails lint, so split it before committing.
- **Component folders**: Under `src/components/` (except ShadCN's `ui/`), each component lives in a folder of its own name inside its domain, and its files keep the component's name:

  ```
  savings-goals/SavingsGoalListItem/
    index.ts                          # barrel: import from @/components/savings-goals/SavingsGoalListItem
    SavingsGoalListItem.tsx
    SavingsGoalListItem.copy.ts       # when it has user-facing strings
    SavingsGoalListItem.stories.tsx
    SavingsGoalListItem.spec.tsx      # or SavingsGoalListItem-tests/ when split
  ```

  Every `.tsx` under `src/components/` other than a story or spec counts as a component or part of one: a module with no JSX is a `.ts`. A `.tsx` is a component's primary file when its name matches its folder's (`Foo/Foo.tsx`). Any other `.tsx` inside that folder (`FooView.tsx`, `FooContainer.tsx`, a sub-component only `Foo` uses) is one of `Foo`'s parts and needs no folder of its own; its tests and stories go in `Foo`'s spec and stories. A sub-component that other components use gets its own folder. By convention a component folder sits inside its domain folder, even when the domain holds one component (`info-tooltip/InfoTooltip/InfoTooltip.tsx`); the rules don't check this. Non-component modules (`.ts` helpers, a domain's shared `copy.ts`) stay where they are.

  Two rules enforce this. `local/component-folder` (`eslint-rules/component-folder.ts`) requires a component `.tsx` to sit in a component folder. `local/component-companions` (`eslint-rules/component-companions.ts`) requires a primary file to have `index.ts`, `Foo.stories.tsx`, and `Foo.spec.tsx` or `Foo-tests/` beside it. A component that genuinely can't have one of these (a context provider with nothing to render, say) turns `local/component-companions` off for its file in `eslint-rules/conventions.ts`, with the reason. Never disable either rule inline: the allowlist spec fails on an inline `eslint-disable` that names either rule.

- **Moving components into folders (move on touch)**: Components from before the folder layout are listed in `eslint-rules/component-folder-allowlist.ts`, which lets them stay where they are. The list only shrinks, and the move is done when it is empty:
  - A PR that **substantially changes a listed component** moves it into its folder (with its View and other parts, copy, stories and specs), adds its `index.ts`, updates its imports, and deletes its entries (one per moved `.tsx`) from the allowlist. A one-line incidental edit doesn't have to move it.
  - A **new component** goes straight into its own folder; never add it to the allowlist. The `Lint` CI job fails a PR that adds an entry, and the allowlist spec fails when a listed file has moved or been deleted.
- **Components**: A component file contains its primary component and props interface. A sub-component may be co-located in the same file if it owns no hooks, state, effects, or context, and is used only by the parent component in that file — e.g., a context wrapper, structural template, or props alias. A sub-component must be in its own file when any of these are true: it owns hooks, state, effects, or context; it is referenced from multiple parents; or it is substantial enough to warrant its own stories or tests (e.g., list items, row components, panels, form sections). All component props must be defined as an explicitly named interface (e.g., `interface UserListProps`), never inline in the function signature (inline types are blocked by `local/component-props-interface`).
- **In-scope splitting of substantially-modified oversized files**: When a PR substantially modifies a file and that change pushes it past the recommended split threshold (more than 20% over the line limit — i.e. ~240 lines for source, ~360 for tests), splitting that file by logical concern is **in scope for the same PR**, not a separate change to defer. If the `/review` skill observes such a file that was _not_ split, it decides — based on how substantial the modification was — whether to require the split within that PR or to defer it to a follow-on `Tech Debt` ticket. Require the split in-PR when the file was substantially reworked; defer to a ticket when the change to the oversized file was incidental or small relative to its size. Either way the unsplit oversized file should not pass silently — it is flagged for a decision.
- **Improve-on-write (Boy Scout Rule)**: Leave code cleaner than you found it. When you make a substantial change inside a domain/feature, take the opportunity to improve its structure — not just land the change. `src/` is currently **type-siloed**: `hooks/`, `services/`, and `lib/` are split away from the `components/<domain>/` they belong to. When you substantially touch a domain, opportunistically move its scattered hook/service/domain-logic files toward that domain's **vertical** and colocate them (spec/stories/copy alongside the component), per the target structure in issue #383. This is the same in-scope, along-a-clean-seam improvement as the split rule above — **not** license for a sprawling reorg of untouched code, and **not** terseness/code-golf; keep the migration scoped to what you touched. Issue #383 is the north star for the target vertical structure; `eslint-plugin-boundaries` will enforce the domain boundaries once configured (tracked in #383). See the cross-project vertical-structuring guidance ("Vertical structuring (colocation)" in `~/.claude/knowledge/guidance/code-style.md`, in the agent knowledge base).
- **Type files**: Convert large type files into barrel-exported directories with one file per logical domain.
- Add a barrel `index.ts` when a component or module directory exposes a public API or already
  follows a barrel pattern (every component folder has one); do not require one for every directory (e.g. ShadCN-generated
  `src/components/ui/` has no barrel by convention).
- Use named exports, not default exports (except for Next.js special route files such as
  pages and layouts, Redux slices, and Storybook story files, where the only allowed default export is the required
  `export default meta`; stories and components must remain named exports). ESLint-enforced
  (`no-restricted-exports`, with the exceptions scoped in `eslint-rules/conventions.ts`).

## Code Conventions

- **Favor type inference.** Explicit generic type arguments (for example, `someFn<Foo>(...)`) are a code smell when TypeScript can infer them.
- **No spurious variables** (`local/no-immediate-return`, auto-fixes where safe). Do not assign a value to a variable only to immediately return it on the next line — return the expression directly instead.
- **Inside `src/`, import through the `@/` alias, never a relative path** (`local/no-relative-imports`, auto-fixes). Stylesheets such as `./globals.css` are the exception, as is a path that leaves `src/`. Code outside `src/` (`eslint-rules/`, `scripts/`) has no alias and keeps relative imports.
- **Client code never calls `fetch` directly; it calls the app's `/api` through `fetchApi` (`@/services/api-fetch`)** (`no-restricted-globals` / `no-restricted-properties`, scoped in `eslint-rules/conventions.ts`): `fetchApi` counts the records the server couldn't read, which the app then tells the user about. Any other client fetch needs a scoped exception in that config.
- **Read stored records only through the helpers that report a bad one** (`local/no-unreported-read`): a collection with `parseCollection` (or `readCollection`, when the result must not be acted on if a record was skipped, or `storedCollection`, `@/lib/firebase/schema/parse-collection`), a single record with its `firebaseTo*()` converter in `readOrReport` (`@/lib/firebase/read-or-report`). Never cast a stored value or catch a converter's error yourself: the record would crash the page or vanish. The rule can't follow a stored value through a variable, so check an entry from `storedCollection` with a schema, not a cast (a write that only looks for a link to another record may `safeParse` just that field).
- **Format and parse dates only through `@/lib/dates`** (`local/no-ad-hoc-date-format`): `CalendarDay` for `YYYY-MM-DD` days (still defined in `@/lib/calendar-day` until #804 moves it), plus the named formatters, `YYYY-MM` months and ISO timestamps. When you need a new format, add a named function there that says whether it reads the local or the UTC calendar. The rule follows date parts into a string or rendered JSX text, directly or through one variable assigned once, not through a helper or an array `.join()`, so don't route around it that way. Tests, stories and fixtures are exempt.
- **No IIFEs** (ESLint-enforced). Extract the logic into a named helper function, or compute the value with a plain expression.
- **No function-style imports** (ESLint-enforced): use module-level `import type { … } from "…"` statements, never inline `import("…").Type` in a type annotation. Dynamic `await import("…")` for services that require conditional loading (e.g., Sentry instrumentation) remains acceptable — only the inline type form is blocked.
- **No unnecessary helpers.** Do not extract logic into a helper function unless it separates significant logic or belongs in a different module. Three similar lines is better than a premature abstraction.
- **Alphabetical ordering** applies wherever sequence has no semantic value, to minimize merge conflicts:
  - **Import statements** — enforced automatically by ESLint (`simple-import-sort`). Run `pnpm lint --fix` to auto-correct.
  - **Enum members and `as const` objects** — enforced by `local/alphabetical-members`, which offers the sort as an editor suggestion rather than an auto-fix. Exempt: enums with any implicit, numeric or computed member (their order sets their values), and objects with a spread or a computed key. Where order is meaningful at runtime (`Object.values` building a dropdown), disable the rule on that line with a reason.
  - **Re-exports in barrel files** — enforced automatically by ESLint alongside import statements.
- **Default fixed value-sets to a structural type, not an `enum`.** For a fixed set of named values use a string union (`type Tier = "investment" | "reserve"`), or an `as const` array when you also need the values at runtime for validation/iteration (`const TIERS = ["investment", "reserve"] as const; type Tier = (typeof TIERS)[number]`). Both stay **structural**, so serialized/wire strings — Firebase documents, query params, API payloads — assign without a cast and emit ~no runtime. A string `enum` is **nominal**: it rejects the underlying literal and forces a cast at every serialization boundary, and a plain `enum` ships a runtime object (`const enum` is unavailable under `isolatedModules`). The deciding question is the serialization boundary: a value that crosses a wire/persistence boundary with no converter seam → structural union / `as const`; an **internal-only** set you iterate as a unit and never serialize raw → an `enum` is fine. An enum already isolated behind a converter seam (`{domain}ToFirebase()` / `firebaseTo{Domain}()`) also stays — the seam centralizes the boundary; the `src/lib/firebase/schema/` enums sit here deliberately and should not be churned. Export any enum you keep from the module barrel.

## Naming Conventions

- **Firebase schema conversions**: `{domain}ToFirebase()` / `firebaseTo{Domain}()`.
- **Redux slices**: File suffix `-slice.ts`.
- **Presentational views**: Components extracted for testability use the `{Component}View` suffix.

## User-Facing Text

- For any new or modified UI component, store user-facing strings in a co-located copy file
  (e.g., `ComponentName.copy.ts` or `copy.ts`) for internationalization (i18n) readiness.
  Do not introduce new hardcoded display strings inline in components you are actively changing.

  Existing hardcoded strings elsewhere in the codebase are technical debt to be migrated over
  time; this rule does not require unrelated cleanup.

- Each export of a copy file is an `as const` object named `{SCOPE}_COPY` (e.g., `HOME_PAGE_COPY`, `USER_PROFILE_COPY`; enforced by `local/copy-file-exports`). A component's own `Component.copy.ts` has one, and a domain's shared `copy.ts` has one per component.

## Documentation

- Keep documentation in sync with the code — outdated docs are worse than no docs.
- Reference docs under `docs/` follow the [Open Knowledge Format (OKF)](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md): every page begins with a YAML frontmatter block whose only required key is `type` (drawn from the vocabulary in [`docs/index.md`](docs/index.md) — `Schema`, `Reference`, `Guide`, `Design`), plus the recommended `title`, `description`, `resource` (path to the asset the page documents), and `tags`. The reserved files `index.md` and `log.md` carry **no** frontmatter (they are navigation / append-only logs) and are exempt.
- **`docs/` must stay navigable from `index.md`.** Every directory that holds docs has an `index.md`; every non-reserved page is linked from the `index.md` in its own directory; and every subdirectory's `index.md` is linked from its parent's `index.md` — so a reader can walk `docs/index.md → sub/index.md → sub/page.md`. When adding a new `docs/` page, include its frontmatter and add a listing entry to the enclosing directory's `index.md`.
- Both rules are enforced in CI by the `rmartz/repo-hygiene-action` action (`.github/workflows/repo-hygiene.yml`): the `okf` check validates frontmatter and the `okf-index` check validates index reachability, configured in `.repo-hygiene.yml`.

## Agent Directive Files

- **All directives live in `AGENTS.md`.** `AGENTS.md` is the single source of truth for a
  directory's agent instructions; author and edit directives there, never in `CLAUDE.md`.
- **Every `AGENTS.md` has a companion `CLAUDE.md`** in the same directory, and every `CLAUDE.md`
  has a companion `AGENTS.md`. The two files are always paired.
- **Every `CLAUDE.md` is a bare wrapper** whose only content is the Claude Code import line
  `@AGENTS.md` — no directives, no other text, no symlinks. This feeds the `AGENTS.md` directives
  to Claude Code while keeping them authored once, so the two files can never drift.
- This pairing is enforced in CI by the `md-pairing` check in the `rmartz/repo-hygiene-action`
  action (`.github/workflows/repo-hygiene.yml`, configured in `.repo-hygiene.yml`).

## React / Next.js Standards

### Framework

- Next.js with App Router (not Pages Router).
- UI components: ShadCN UI. Do not install other component libraries.
- Styling: Tailwind CSS (comes with ShadCN). No CSS modules or styled-components.

### Client Components

- `"use client"` directive required on all React client components (Next.js App Router).
- React hooks must be called unconditionally — hooks before any early returns.

### JSX

- **No imperative logic inside JSX.** Imperative logic means anything that requires a statement rather than an expression: `const`/`let` declarations, `if`/`switch` blocks, loops, or any sequence of statements that produces a result through side effects. All such logic must live in the component body before the `return` statement, or be extracted into a child component. Expressions of any complexity are permitted directly in JSX — ternaries, logical operators (`&&`, `||`, `??`), method chains (`.map()`, `.filter()`, `.find()`), nested function calls, and template literals are all fine as long as they form a single expression with no intermediate bindings. Multi-statement callback functions passed as JSX props (e.g. `onChange={(e) => { setValue(e.target.value); setError(undefined); }}`) are permitted — the prohibition targets imperative logic in JSX structure, not callback bodies.

### Component Naming

- A capitalized function that returns JSX is a component: render it as `<Name />`, never call it as `Name()` (that runs its hooks in the caller), and give it one props object (`local/no-capitalized-jsx-helper`). A render helper is camelCase (`renderRow`).
- Never name a component, helper or JSX value in SCREAMING_CASE (`local/no-screaming-case-jsx`).

### Hover Information

- Show every piece of hover-only information with `InfoTooltip` (`src/components/info-tooltip/`). The ShadCN `Tooltip` parts in `src/components/ui/tooltip.tsx` are the primitive behind it; don't use them directly for information (importing them outside `info-tooltip/` is ESLint-blocked).
- It must show immediately: no hover delay. It also opens on keyboard focus, and on tap for touch screens, which have no hover.
- It must always have a visible cue that more information is available. `InfoTooltip` gives its text a dotted underline and an info icon; don't restyle that away.
- A warning icon is itself the cue. For a warning, use `InfoTooltip`'s `variant="warning"`, which shows the warning triangle in the warning colour in place of the info icon. Never pair a hazard icon with the info icon (a hazard icon inside `InfoTooltip` is ESLint-blocked).
- Never use a bare `title` attribute for information (ESLint-blocked on DOM elements). It shows only after a delay, has no visual cue, and never appears on touch screens.
- An icon-only button names its action with `aria-label`; that is a label, not hover information, and needs no tooltip.

### Component Structure

- Components should have a single JSX return statement. Invalid states should be prevented by the type system or guarded against by the calling component. An early `return null` can be acceptable if the invalid state is infeasible for the parent component to detect, but the component itself should be returned as a single JSX block.

## Storybook

- Story files are co-located with their component, in its folder: `ComponentName/ComponentName.stories.tsx` (see "Component folders" under [File Organization](#file-organization)). `local/component-companions` requires one for every component in the folder layout.
- When adding or modifying a UI component, add or update its Storybook story to cover key visual states.
- Stories should use mock data fixtures — never import from Firebase or depend on runtime providers (QueryClient, Redux store, Next.js router). In story files ESLint blocks value imports of the `firebase` and `firebase-admin` SDKs, those providers, `@/services`, `@/hooks` and `@/store`; the schema types and enums in `@/lib/firebase` stay importable.
- Components that are too hook-dependent to render in isolation should use a presentational split: extract rendering into a `ComponentNameView` that accepts callbacks, and keep the original as a thin wrapper that wires up hooks.

## Component Tests

- Test files are co-located with their component, in its folder: `ComponentName/ComponentName.spec.tsx`, or `ComponentName/ComponentName-tests/` once split (see "Component folders" under [File Organization](#file-organization)). `local/component-companions` requires one or the other for every component in the folder layout.
- When adding or modifying a UI component, add or update its test to verify rendering behavior and key prop-driven states.
- Use `@testing-library/react` with `vitest`. Always call `afterEach(cleanup)` (`local/require-rtl-cleanup`).
- Do not use `.toBeInTheDocument()` (ESLint-enforced) — use `.toBeDefined()` or check `.textContent` instead.
- Assert against copy constants (e.g., `HOME_PAGE_COPY`) rather than hardcoded strings.
- Test presentational view components directly; avoid mocking hooks in tests where possible.

## Testing Conventions

- Use `describe`/`it` from Vitest, not `test` (ESLint-enforced).
- Test fixture generators use `make{DomainName}()` (e.g., `makeUser()`, `makeSession()`).
- When splitting large test files, organize into `{module}-tests/` directories.
- Sample and test data uses generic or parody names, never real company names.

### Test Design

- **Control inputs and outputs.** Do not rely on a function's default return values as the assertion of a test unless the purpose of the test is specifically to verify those defaults. Use explicit, non-default values so a passing test proves the value was produced by logic, not inherited from an initializer.
- **One reason to fail per test.** Each test should assert a single logical outcome. Helper functions are fine, but if a test invokes two functions from the codebase it should be explicitly testing how those two interact. Incidental coverage of a second function is not a reason to combine assertions.
- **Keep tests simple.** A failing test should make it immediately obvious whether the failure is a bug or an intentional change in behavior. If understanding a failure requires reading more than one layer of test setup or multiple assertions, split the test.
- **Granularity scales with level of abstraction.** Low-level functions (pure utilities, serializers) warrant thorough edge-case coverage. High-level functions (service orchestration) should have smoke tests that verify they correctly apply the lower-level logic — not re-test every edge case that belongs in the lower-level tests.

## Firebase Schema Migrations

**Launch status: launched (owner-only data).** This line is the one marker of which rules below apply. Launch is when real user data starts being stored in production; the repository owner's own finances have been stored there since December 2026. `(owner-only data)` means production holds only the owner's own data, which allows the owner-only exception below; it is dropped before anyone else's data is stored. Change this line only when the repository owner says so, and never infer its state yourself.

- A **breaking change** is any modification to the Firebase Realtime DB path structure or field format that would cause existing stored data to be misread, ignored, or crash the application — for example: renaming a path segment, changing a field's type, removing a required field, or altering an enum's serialized value.
- Additive changes (new optional fields with safe defaults in `firebaseTo*()` helpers, new path segments that existing code ignores) are not breaking and never require a migration.
- Every breaking change, before or after launch, documents the new shape in `docs/database-schema.md`, keeping its OKF frontmatter (see the Documentation section) accurate.
- Every breaking change, before or after launch, **keeps the test fixtures working**: update the sample data the `/test-user` page and `scripts/seed-staging.mjs` load (`src/server/test-user/staging-profiles.ts`), and any other seed or fixture data, to the new shape in the same PR.

Before launch, stored data was ephemeral, which is why older notes in `docs/database-schema.md` say a change needed no migration.

### From launch

Once real user data is stored in production:

- **Never make a breaking schema change without a migration**, except under the owner-only exception below.
- Before merging a breaking schema change, provide a migration script (unless the owner-only exception applies) in `scripts/migrations/` that reads the old data shape and writes it in the new shape. The script must be idempotent (safe to run multiple times) and must not delete old data until the migration is verified complete.
- Document the migration in `docs/database-schema.md` alongside the schema change.
- **Owner-only exception**, only while the status line says `(owner-only data)`, only for data under `users/{uid}` (all that export and restore cover), and only if the owner agrees in the PR and confirms that production holds no one else's data (quote their words in a PR comment): a breaking change may ship a manual path in place of a migration script. The PR gives the exact edits to make to `data` in an export file, or commits a small script under `scripts/export-edits/`, with a spec, that turns an old export file into a new one and never touches the database. It leaves `DATA_EXPORT_VERSION` alone, so the new release still accepts the edited file. `docs/database-schema.md` records the edits or names the script with the change. The steps, in this order:
  1. Before the merge, the owner exports their data on the current release (**Export my data** on /profile) and notes the figures on the pages the change affects. The file is also the backup. If the export is refused as too large, the change needs a migration script instead.
  2. Merge only when the owner is ready. Order any database-rules change around the merge as [Deploying to production](docs/database-rules-deployment.md#deploying-to-production) says. Close every other tab and device before the export, and between the export and the restore use neither the app (beyond step 3) nor its MCP tools: anything written then is lost.
  3. Once production runs the new release, apply the edits to a copy of the file, restore it (**Restore from a file…** on /profile), and check that the affected pages show the figures noted in step 1. Opening the app may first write to the old-shape data (closing an ended month, say); the restore replaces it. If the restore is refused (it then writes nothing) or the data reads wrong, fix the copy and restore again. If that can't be done quickly, revert the PR on `main`, revert any rules it deployed, and restore the untouched backup once the old release is live.
- The long-term answer is versioned data folders, where the server upgrades all of a user's data at once (#744). Until that is live, the rules here apply.

## Firebase Security Rules

- Security rules live only in `firebase/database.rules.json`; never edit them in the Firebase console. The `Database Rules` workflow deploys them to staging on merge to `main`, and production needs a manual, approved run. See [`docs/database-rules-deployment.md`](docs/database-rules-deployment.md).

## GitHub Issues

- When picking the next task from a milestone, use `gh issue list --milestone "<milestone title>" --state open`.

## Git Conventions

- Branch names: lowercase with hyphens, prefixed by type: `feature/`, `chore/`, `refactor/`, `docs/`, with issue number suffix (e.g., `feature/user-profile-42`).
- Commit messages: imperative verbs (Add, Implement, Fix, Update, Extract, Remove). No `feat:`/`fix:` prefixes.
- PR titles must follow Conventional Commits format: `<type>: description` or `<type>(<scope>): description`. Valid types: `feat`, `fix`, `docs`, `chore`, `refactor`, `test`, `style`, `perf`, `ci`, `build`, `revert`. A `!` suffix is allowed before the colon to denote breaking changes (e.g., `feat!: remove legacy auth`). This is enforced by pr-policy's `title` check, part of the `pr-policy` check.
- PR descriptions must use `Closes #123`, `Fixes #123`, or `Resolves #123` to trigger GitHub's automatic issue close on merge. Phrases like "Addresses #123" or "Related to #123" do NOT trigger auto-close.
- PR descriptions must be descriptive prose, not a task checklist. A good description covers: (1) what the PR does and why, (2) key technical decisions or non-obvious implementation choices, and (3) for PRs with user-facing changes, manual testing steps. Task checklists, placeholder text, and generated implementation logs are not acceptable substitutes.
- **Vercel preview deploys are opt-in with the `preview` label.** Test locally on a `<name>.localhost` host by default (see [Common Commands](#common-commands)). Add `preview` only to a PR that needs a real hosted domain, such as one that changes Google sign-in. Routine previews of every functional PR used up Vercel's daily deploy quota. A labelled PR, drafts included, deploys once when the label is added and again on each push. Removing the label stops further deploys. The title type alone never deploys. The `Preview Deploy` workflow (`.github/workflows/preview-deploy.yml`) calls the shared [`rmartz/vercel-preview-ci`](https://github.com/rmartz/vercel-preview-ci) reusable workflow, which deploys via the Vercel CLI and posts the URL as a sticky PR comment. Each preview is also aliased to `pr-<N>.preview.budget.reedmartz.com`, the host to test on (Google sign-in only works on hosts under `budget.reedmartz.com`). Even with `preview`, a `[WIP]`-titled PR or one labelled `no preview` or `do not merge` gets no preview; after dropping `[WIP]`, push to deploy, since a title edit never redeploys. Automatic Git-integration previews are disabled by `git.deploymentEnabled` in `vercel.json`, which deploys `main` to production and no other branch.
- **Three deploy tiers.** Production is `main`'s code with Production config (Vercel Git integration, `budget.reedmartz.com`). Staging is `main`'s code with Preview (staging Firebase) config: the `Staging Deploy` workflow (`.github/workflows/staging-deploy.yml`) calls `rmartz/vercel-preview-ci`'s `vercel-staging.yml` on every push to `main`, deploys a preview (never `--prod`) and aliases it to `staging.budget.reedmartz.com`. Preview is a PR's code with Preview config (above), served at its own `pr-<N>.preview.budget.reedmartz.com` host so it never competes with the staging host. Staging and previews share the Vercel Preview environment and its config (`deployment/staging.yml`). The one exception is values scoped in Vercel to the `staging` placeholder branch, such as `NEXT_PUBLIC_APP_ENV=staging`, which the staging deploy pulls via `env-branch: staging`. PR previews report `NEXT_PUBLIC_APP_ENV=preview`. This follows vercel-preview-ci's [golden pattern](https://github.com/rmartz/vercel-preview-ci/blob/main/docs/golden-pattern.md).
- **`pr-policy` judges each PR's own content and keeps the UAT gate.** The `pr-policy` workflow (`.github/workflows/pr-policy.yml`) runs `rmartz/pr-policy-action`, which posts the `pr-policy` verdict (a check-run plus a matching commit status) and owns the `CI approval needed` label. As a Next.js app this repo keeps the UAT gate (no `skip-uat`): a code PR stays pending until its latest push carries `no UAT needed` or a person's `UAT passed`. UAT covers only the app's user-facing behavior; CI and other tooling (workflows, actions, `scripts/`, lint/format/test config) is never user-facing, and a CI loosening needs `CI change approved` instead. Test-only, docs, CI and tooling, dependency-only, metadata-only, and `refactor`-titled PRs are exempt automatically. The workflow uses `pull_request_target` and never checks out PR code; the Action reads everything through the API.
- **`bot-automerge` auto-merges green Dependabot patch/minor bumps.** The `bot-automerge` workflow (`.github/workflows/bot-automerge.yml`) calls the [`rmartz/bot-automerge-action`](https://github.com/rmartz/bot-automerge-action) reusable workflow, which arms GitHub-native auto-merge with a `rmartz-merge-bot` App token (`MERGE_BOT_CLIENT_ID` / `MERGE_BOT_PRIVATE_KEY`, set as both Actions and Dependabot secrets). Auto-merge lands once the required checks, `merge-safety` and the `pr-policy` UAT gate included, pass. Every other PR is driven and merged by its author.
