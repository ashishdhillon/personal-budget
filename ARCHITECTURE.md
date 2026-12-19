# Technical Architecture Reference

This document captures non-business-logic technical decisions, patterns, and infrastructure setup for building a Next.js application with Firebase, Vercel, and high test coverage.

## Stack

| Layer           | Technology                      | Purpose                                        |
| --------------- | ------------------------------- | ---------------------------------------------- |
| Framework       | Next.js (App Router)            | Fullstack React with SSR/API routes            |
| Language        | TypeScript (strict mode)        | Type safety throughout                         |
| Package Manager | pnpm                            | Fast, disk-efficient dependency management     |
| UI Components   | ShadCN UI + Tailwind CSS        | Composable, accessible component primitives    |
| State (server)  | TanStack Query                  | Server state caching, polling, invalidation    |
| State (client)  | Redux Toolkit                   | Local UI state (forms, config panels)          |
| Database        | Firebase Realtime Database      | Persistent storage with real-time push         |
| Auth            | Firebase Admin SDK (server)     | Session-based auth via API routes              |
| Hosting         | Vercel                          | Deployment, preview URLs, edge functions       |
| Testing         | Vitest + @testing-library/react | Unit, component, and integration tests         |
| Visual Testing  | Storybook 10                    | Component development and visual documentation |
| CI/CD           | GitHub Actions                  | Lint, format, test, build on every PR          |
| Monitoring      | Sentry                          | Error tracking (client + server + edge)        |

## Project Structure

```
project-root/
├── src/
│   ├── app/                    # Next.js App Router pages and API routes
│   │   ├── page.tsx            # Home page
│   │   ├── [dynamic]/          # Dynamic route segments
│   │   └── api/                # API route handlers
│   ├── components/
│   │   ├── ui/                 # ShadCN UI primitives (auto-generated, excluded from lint/prettier)
│   │   ├── {feature}/          # Feature-specific components with co-located stories and tests
│   │   └── {shared}/           # Shared components
│   ├── lib/
│   │   ├── firebase/           # Firebase Admin + client SDK wrappers
│   │   │   ├── admin.ts        # Server-side Firebase Admin initialization
│   │   │   ├── client.ts       # Client-side Firebase SDK initialization
│   │   │   └── schema/         # TypeScript types and serialization helpers
│   │   ├── types/              # Core domain types (barrel-exported)
│   │   └── utils.ts            # Shared utility functions (e.g., cn() for Tailwind)
│   ├── server/
│   │   ├── types/              # API response types (public-facing)
│   │   └── utils/              # Server-only helpers (auth, validation)
│   ├── services/               # Data access layer (Firebase-backed)
│   ├── hooks/                  # Custom React hooks (barrel-exported)
│   ├── store/                  # Redux Toolkit slices
│   └── test-setup/             # Vitest setup files (mocks, globals)
├── .storybook/                 # Storybook configuration
├── .github/
│   ├── actions/setup/          # Composite action: pnpm + Node.js + install
│   └── workflows/              # CI workflows
├── docs/                       # Feature documentation
├── package.json
├── tsconfig.json
├── next.config.ts
├── vitest.config.mts
├── eslint.config.js            # Flat config with typescript-eslint + react-hooks + storybook; conventions from eslint-rules/conventions.ts
├── eslint-rules/               # This repo's own ESLint rules (the `local` plugin), with RuleTester specs
├── postcss.config.mjs
└── .prettierignore
```

## Firebase Architecture

### Packages

- `firebase` (client SDK) — browser-side Firebase access
- `firebase-admin` (server SDK) — server-side Firebase access via API routes

### Initialization

Both SDKs are lazily initialized to avoid errors during static builds (CI has no Firebase env vars). The template provides product-agnostic app accessors — projects import the specific Firebase products they need (Realtime Database, Firestore, Auth, Storage, etc.) on top of these:

```typescript
// Client: src/lib/firebase/client.ts
import { getClientApp } from "@/lib/firebase/client";
import { getDatabase } from "firebase/database";
// or: import { getFirestore } from "firebase/firestore";
// or: import { getAuth } from "firebase/auth";

const db = getDatabase(getClientApp());

// Server: src/lib/firebase/admin.ts
import { getAdminApp } from "@/lib/firebase/admin";
import { getDatabase } from "firebase-admin/database";

const db = getDatabase(getAdminApp());
```

Product instances should be accessed via function calls, never module-level constants.

### Database Schema Pattern (Realtime Database)

When using Realtime Database, separate public and private data at the path level:

```
/{collection}/{id}/public    # World-readable data (client SDK subscribes here)
/{collection}/{id}/private   # Server-only data (Admin SDK only)
```

### Serialization Layer

- TypeScript types define the domain model
- `{domain}ToFirebase()` converts domain objects to Firebase-safe format (no `undefined` values)
- `firebaseTo{Domain}()` converts Firebase snapshots back to domain objects with defaults
- Boolean settings are always written explicitly (not sparse) and deserialized with `?? false`

### Real-Time Updates (Realtime Database)

- UI reads should go through the server data layer (`src/server/data/*`) behind an `/api/*` endpoint, with a client RTDB subscription only as a live layer on top of that static load. Hooks not yet moved to this pattern still subscribe directly with a bare `useRealtimeSubscription`
- `useLiveBackedQuery` (`src/hooks/use-live-backed-query.ts`) runs both: it loads the static endpoint through TanStack Query and subscribes with the shared `useRealtimeSubscription` hook (`src/hooks/use-realtime-subscription.ts`, `onValue`), and the live value supersedes the static one once it arrives. If the subscription fails, the hook prefers the static value instead, since a failed subscription keeps its last value. The reconciliation account and expense hooks use it
- Server pre-computes per-user state and writes it to per-user paths — clients never need to derive state
- TanStack Query caches the data; `useLiveBackedQuery` loads each key once while the live layer is healthy (when it reports an error, the hook refetches once and then as usual on focus or reconnect), and writes every live value into its cache entry, so a remount starts from the latest value. Writes still made through the client SDK need no invalidation, since the live layer reports them; mutations through API routes invalidate the cache

### Environment Variables

| Variable                 | Side   | Description                                                  |
| ------------------------ | ------ | ------------------------------------------------------------ |
| `FIREBASE_PROJECT_ID`    | Server | Firebase project ID                                          |
| `FIREBASE_CLIENT_EMAIL`  | Server | Service account email                                        |
| `FIREBASE_PRIVATE_KEY`   | Server | Service account key (literal `\n`)                           |
| `FIREBASE_DATABASE_URL`  | Server | RTDB URL                                                     |
| `NEXT_PUBLIC_FIREBASE_*` | Client | Client SDK config (API key, auth domain, project ID, DB URL) |

`NEXT_PUBLIC_` variables are bundled into client JavaScript — this is by design. Access control is enforced by Firebase security rules (RTDB rules or Firestore rules), not by hiding these keys.

## Vitest Configuration

Three test projects in `vitest.config.mts`:

```typescript
{
  test: {
    projects: [
      {
        // Unit tests (actions, services, utilities)
        test: { name: "node", environment: "node", include: ["eslint-rules/**/*.spec.ts", "scripts/**/*.spec.ts", "src/**/*.spec.ts"] },
      },
      {
        // Hook tests (require React context)
        test: { name: "hooks", environment: "happy-dom", include: ["src/hooks/**/*.spec.ts"] },
      },
      {
        // Component tests (require DOM)
        test: { name: "components", environment: "happy-dom", include: ["src/**/*.spec.tsx"] },
      },
    ],
  },
}
```

The file extension convention (`.spec.ts` vs `.spec.tsx`) determines which project runs each test. This keeps the split automatic — no manual tagging or directory-based routing needed.

### Test File Conventions

- Co-located with source: `Component.spec.tsx`, `utility.spec.ts`
- Component tests use `@testing-library/react` with `afterEach(cleanup)`
- No jest-dom matchers — use `.toBeDefined()` or `.textContent`
- Test fixtures use `make{Domain}()` factory functions
- Large test files split into `{module}-tests/` directories

## Storybook Configuration

### Setup

- Framework: `@storybook/nextjs-vite`
- Addons: `addon-a11y`, `addon-docs`, `eslint-plugin-storybook`
- Tailwind loaded via `globals.css` import in `.storybook/preview.ts`

### Conventions

- Stories co-located as `ComponentName.stories.tsx`
- Presentational split for hook-dependent components: `{Component}View` accepts callbacks
- Mock data fixtures — no Firebase, no providers
- ESLint: strict TS rules relaxed for `.stories.tsx`; `.storybook/` and `storybook-static/` ignored

### Future Evaluation

- Chromatic for visual regression testing
- `@storybook/addon-vitest` for story-based integration testing
- `@storybook/addon-onboarding` — interactive first-launch walkthrough. Low value for solo/small-team projects where conventions are documented in AGENTS.md. May be useful for projects with frequent new contributors who need to learn the story writing workflow.

## ESLint Configuration

Flat config (`eslint.config.js`) with:

- `typescript-eslint` strict + stylistic type-checked rules for TypeScript in `src/`, `scripts/`, `eslint-rules/` and the repo root
- `react-hooks` plugin (rules-of-hooks + exhaustive-deps as errors)
- `eslint-plugin-storybook` flat/recommended
- `no-restricted-syntax` / `no-restricted-imports` / `no-restricted-exports` entries that enforce AGENTS.md conventions
- The `local` plugin from `eslint-rules/`: rules written for this repo (relative imports, spurious variables, nullish `String()`, JSX naming, props interfaces, alphabetical members, copy files, test cleanup). Each one replaces a convention that review used to catch by hand; see "Preventing Recurrence" in AGENTS.md
- Relaxed rules for test files (`*.spec.ts(x)`) and story files (`*.stories.tsx`)
- Ignored: `dist/`, `node_modules/`, `.next/`, `storybook-static/`, `.storybook/`, `src/components/ui/`

## CI/CD Pipeline

### GitHub Actions

**Composite setup action** (`.github/actions/setup/action.yml`):

```yaml
- pnpm/action-setup (install pnpm)
- actions/setup-node (with cache: "pnpm")
- pnpm install --frozen-lockfile
```

**CI checks** (run on every PR):

| Job    | Command                                | Purpose                                          |
| ------ | -------------------------------------- | ------------------------------------------------ |
| Tests  | `pnpm test`                            | Vitest across all projects                       |
| Lint   | `pnpm lint`                            | ESLint with zero warnings                        |
| Format | `pnpm format:check`                    | Prettier check                                   |
| Build  | `pnpm build`                           | Next.js production build                         |
| Build  | `node scripts/check-client-sentry.mjs` | The browser bundle includes Sentry's entry point |

**Claude Code** (`issue_comment`, `pull_request_review_comment`, `issues`): Optional — runs Claude Code action when `@claude` is mentioned in issues/PRs. Requires `ANTHROPIC_API_KEY` secret.

### Vercel

- Opt-in preview deployments: only PRs labelled `preview` (see the Git Conventions in [AGENTS.md](AGENTS.md))
- Production deployment on merge to main
- Root directory: project root (no subdirectory)

## Service Layer Pattern

### Separation of Concerns

```
API Route → Service (data access) → Firebase
```

- **Services**: Pure data access — read/write Firebase. No business logic.
- **Business logic modules**: Domain-specific logic separated from data access.

### Service Conventions

- Service functions accept and return typed interfaces, never raw Firebase snapshots
- Timestamps converted to `Date` objects at the service boundary
- Each domain gets its own service file or directory
- Components never import Firebase directly — all data access goes through services or hooks

## State Management

### Server State (TanStack Query)

- Data fetched via `useQuery` with Firebase `onValue` for real-time push
- Mutations via `useMutation` → API routes → Firebase Admin SDK
- Cache invalidation on successful mutation

### Client State (Redux Toolkit)

- Used for local UI state only (forms, config panels)
- Slices in `store/{feature}-slice.ts`
- Connected to components via `useAppSelector` / `useAppDispatch`

### Providers Pattern

A client boundary component wraps the app with all required providers:

```
Root Layout → Providers ("use client") → QueryClientProvider → AuthProvider → Pages
```

`QueryClient` is created via `useState` inside the Providers component to avoid re-creation on re-renders.

### Real-Time Pattern

```
Firebase RTDB push → onValue callback → TanStack Query cache update → React re-render
```

No polling needed for subscribed paths. Mutations write to Firebase (through API routes or, for now, the client SDK), which triggers the push.

## Authentication Pattern

Firebase Auth with email/password, using an HttpOnly session cookie for server-side verification:

1. **Client** — `AuthProvider` subscribes to `onAuthStateChanged` and exposes `{ user, loading }` via `AuthContext`. The `useAuth()` hook consumes this context.
2. **Sign-in / Sign-up** — `src/services/auth.ts` wraps Firebase SDK calls (`signIn`, `signUp`, `sendPasswordReset`, `signOut`). After a successful sign-in, the client posts the Firebase ID token to `POST /api/auth/session`, then `router.replace`s to `postAuthPath(next)` (`src/lib/auth/post-auth-path.ts`: same-origin paths only; an absent, off-site or `/` target goes to `AUTHENTICATED_HOME_PATH`). Sign-up always lands on `AUTHENTICATED_HOME_PATH`.
3. **Session cookie** — `POST /api/auth/session` exchanges the ID token for a Firebase session cookie (via Admin SDK `createSessionCookie`) and sets it as an HttpOnly, Secure, SameSite=Strict cookie. `DELETE /api/auth/session` clears it.
4. **Middleware** — `src/middleware.ts` runs on the Edge Runtime (Next.js middleware is always Edge; `export const runtime` is ignored). It reads the session cookie and verifies it as an RS256 JWT using the Web Crypto API against Firebase's public JWKS endpoint (`https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com`). No Node.js built-ins are required. Unauthenticated users are redirected to `/sign-in`; authenticated users visiting `/` or auth pages are redirected to `AUTHENTICATED_HOME_PATH` (`/dashboard`).
5. **Local test users** — under `next dev` only, a signed-out `<name>.localhost` is sent to `/test-user` instead of the landing page or `/sign-in`. See [Staging Test Accounts](docs/staging-test-accounts.md#local-test-users).
6. **Data access** — All RTDB paths are scoped to the authenticated user's `uid`, enforced by Firebase security rules.

## Key Packages

### Dependencies

| Package                                                | Purpose                              |
| ------------------------------------------------------ | ------------------------------------ |
| `next`                                                 | Fullstack React framework            |
| `react` / `react-dom`                                  | UI rendering                         |
| `@reduxjs/toolkit` / `react-redux`                     | Client state management              |
| `@tanstack/react-query`                                | Server state management              |
| `firebase`                                             | Client SDK (real-time subscriptions) |
| `firebase-admin`                                       | Server SDK (data mutations)          |
| `@sentry/nextjs`                                       | Error tracking                       |
| `@vercel/analytics`                                    | Usage analytics                      |
| `class-variance-authority` / `clsx` / `tailwind-merge` | ShadCN UI utilities                  |
| `lucide-react`                                         | Icons                                |

### Dev Dependencies

| Package                                                                                  | Purpose                                        |
| ---------------------------------------------------------------------------------------- | ---------------------------------------------- |
| `typescript`                                                                             | Type checking                                  |
| `vitest` / `@testing-library/react` / `happy-dom`                                        | Testing                                        |
| `storybook` / `@storybook/nextjs-vite`                                                   | Component development                          |
| `eslint` / `typescript-eslint` / `eslint-plugin-react-hooks` / `eslint-plugin-storybook` | Linting                                        |
| `prettier`                                                                               | Formatting                                     |
| `prettier-plugin-tailwindcss`                                                            | Automatic Tailwind class sorting (recommended) |
| `husky` / `lint-staged`                                                                  | Pre-commit hooks                               |
| `tailwindcss` / `@tailwindcss/postcss` / `postcss`                                       | Styling                                        |
| `shadcn`                                                                                 | ShadCN UI CLI                                  |

## Initialization Checklist

When starting a new project from this template:

1. Click "Use this template" on GitHub
2. Clone the new repository and run `pnpm install`
3. Copy `.env.example` to `.env.local` and fill in Firebase credentials
4. Configure Firebase project + environment variables
5. Set up Vercel project with GitHub integration
6. Add `ANTHROPIC_API_KEY` secret to GitHub repository settings (for Claude Code workflow)
7. Update `AGENTS.md` / `CLAUDE.md` with project-specific conventions
