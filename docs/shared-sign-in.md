---
type: Guide
title: Shared Sign-in
description: How one sign-in carries across PR previews and local dev servers, what keeps it out of staging and production, and how to use it for testing.
resource: src/lib/auth/shared-sign-in-scope.ts
tags: [auth, session, preview, staging, testing]
---

# Shared Sign-in

Sign in once on any PR preview (`pr-<N>.preview.budget.reedmartz.com`) and every
other preview opens signed in as the same user. The same goes for `next dev`
servers on different `localhost` ports.

## Using it for testing

1. Open any PR preview and sign in, ideally as a
   [staging test account](staging-test-accounts.md).
2. Open another PR's preview in the same browser. It loads signed in.
3. Sign out on either one. The others go to the sign-in page on their next page
   load, navigation, or when their tab regains focus. Signing in as someone else
   switches them the same way.

Things to know:

- Both previews must be built from code that has this feature. An older branch
  needs `main` merged in; until then it keeps its own separate sign-in.
- Use the `pr-<N>.preview…` host. The raw `*.vercel.app` address doesn't share.
- Locally, use the same hostname for both servers: `localhost` and `127.0.0.1`
  don't share cookies. `.env.local` must point at the staging project.
- Vercel's own login in front of previews is separate and still applies.
- A signed-in page that stays blank with "Could not restore the shared sign-in" in
  the console means the exchange failed (for example, Firebase was unreachable).
  It retries every minute; reload to retry sooner.

## How it works

Being signed in takes two things: a session cookie, which the server reads, and a
Firebase user in the browser, which live database subscriptions use.

- **Cookie.** Previews set `preview_session` for `.preview.budget.reedmartz.com`
  and read only that cookie. The separate name means a leftover host-only
  `session` cookie can't win over it, and previews without this feature ignore it.
  Local servers keep the usual `session` cookie, which browsers already share
  between ports. The preview cookie is `SameSite=Lax` rather than `Strict`, so a
  preview opened from a link in its PR still receives it.
- **Firebase user.** On these hosts the Firebase client keeps its user in memory
  only. Each page load asks `POST /api/auth/session/exchange` who the cookie
  belongs to and signs in with the custom token it returns, so the cookie alone
  decides who is signed in.
- **Staying in step.** An open page asks again on each navigation, on focus and
  when the session expires. If the cookie is gone or is another user's, the page
  reloads: the middleware sends it to `/sign-in`, or it starts again as the new
  user. Until then, its API requests name the user the page is showing
  (`x-page-user`) and the server refuses them if the cookie is someone else's, so
  a page never mixes two users.

## Limits that keep it safe

- **Where it is on.** `sharedSignInScope()` allows only the staging Firebase
  project together with either a `pr-<N>.preview…` host whose
  `NEXT_PUBLIC_APP_ENV` is `preview`, or a local host under `next dev`. Anything
  else, including a missing value, is off: the exchange returns 404 and cookies
  stay on their own host. Staging shares Vercel's Preview environment with
  previews, so `VERCEL_ENV` can't be used to tell them apart. The exchange also
  requires the server's own `FIREBASE_PROJECT_ID` to be staging.
- **Who may call it.** Same-origin requests only. The cookie is checked for
  revocation, and one that is expired or revoked is cleared. Responses
  are `no-store`.
- **How long it lasts.** The exchange never issues or extends a cookie. Its tokens
  carry a `sharedSession` claim, and `POST /api/auth/session` refuses ID tokens
  that have it, so an exchanged sign-in can't start a new five-day session. API
  routes refuse them as `Bearer` tokens too.

**Accepted tradeoff:** code in any PR preview can use the shared sign-in. Code written
to misuse it could also keep the Firebase sign-in it receives, which reaches the
staging database directly, after the cookie has gone. Previews reach only the staging Firebase project and sit behind Vercel's login.
