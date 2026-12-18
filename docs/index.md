This directory follows the [Open Knowledge Format (OKF)](https://github.com/GoogleCloudPlatform/knowledge-catalog/blob/main/okf/SPEC.md): each page is a markdown file with a YAML frontmatter block, and pages cross-link with normal markdown links. The frontmatter lets agents retrieve the right reference material before a task without parsing prose.

Each page's `type` is drawn from this repo's vocabulary:

- **Schema** — structured descriptions of a data shape or storage layout (fields, paths, types).
- **Reference** — factual reference material for a subsystem (architecture, deployment config, domain glossary).
- **Guide** — procedural how-to documentation (setup steps, runbooks).
- **Design** — forward-looking design proposals and architecture plans for features not yet built (or mid-build).

This is a `type` convention, not a closed set — add a new value when none fits, and record it here.

# Schema

- [Firebase Realtime Database Schema](database-schema.md) - Path structure, field formats, and security rules for all user data in the Firebase Realtime Database.

# Reference

- [Dependabot grouping audit](dependabot-audit.md) - How `scripts/dependabot-audit.mjs` classifies every Dependabot PR's outcome and reports per-group intervention rates, keeping the `dependabot.yml` grouping evidence-based.
- [Storybook CI (shared rmartz/storybook-ci)](storybook-ci.md) - How the Storybook story suite, build (with its canary render check), and screenshot gallery delegate to the shared rmartz/storybook-ci reusable workflows, and the `STORYBOOK_SCREENSHOT_PAT` setup.
- [Open Knowledge Format (OKF)](open-knowledge-format.md) - How this repo structures `docs/` as OKF (frontmatter, the `type` vocabulary, reserved files, index reachability), with Google's spec as the authoritative reference.

# Guide

- [Deploying the Database Rules](database-rules-deployment.md) - How `firebase/database.rules.json` reaches the staging and production Realtime Databases, how drift is detected, and the one-time credential setup.
- [Staging Test Accounts](staging-test-accounts.md) - Sign in locally as an isolated test user with no password at `<name>.localhost`, and the seeded email/password test users in the staging Firebase project.
- [Testing the MCP server](mcp-server-testing.md) - Mint a staging ID token and exercise the MCP tools (locally or against a preview) from a Claude Code session or the CLI.

# Design

- [Versioned data roots](data-versioning.md) - How stored data changes shape after launch: each user's data in a folder named for its version, upgraded all at once by the server with the old folder kept as a backup, and older tabs kept from writing.
- [Savings Goal Liquidity Planning](savings-goal-liquidity-planning.md) - Purchase-date-aware savings goals that glide funds between investments and cash to hit expected purchase dates without forced sales, via a planning layer that emits a thin liquidity target the reconcile engine executes.
