---
type: Guide
title: Deploying the Database Rules
description: How firebase/database.rules.json reaches the staging and production Realtime Databases, how drift is detected, and the one-time Google Cloud and GitHub setup.
resource: .github/workflows/database-rules.yml
tags: [firebase, security-rules, deployment, staging, production, ci]
---

# Deploying the Database Rules

`firebase/database.rules.json` is the source of truth for the Realtime Database
security rules in both Firebase projects. Change it in a PR and never edit rules
in the Firebase console: the next deploy overwrites console edits.

A project with missing or outdated rules is easy to miss. Server endpoints use
the Admin SDK, which bypasses rules, so only pages that read the database from
the browser fail, with "Permission denied".

## How the rules are deployed

The [`Database Rules`](../.github/workflows/database-rules.yml) workflow runs
[`scripts/database-rules.mjs`](../scripts/database-rules.mjs), always from `main`:

| Trigger                                 | Staging             | Production                       |
| --------------------------------------- | ------------------- | -------------------------------- |
| Push to `main` that changes the rules   | Deployed            | Not touched                      |
| Daily schedule                          | Checked for drift   | Not touched                      |
| Manual run (**Actions → Run workflow**) | Checked or deployed | Checked or deployed, on approval |

A deploy uploads the file, then reads the rules back and compares them. A check
only compares. Either fails the run if the live rules differ from the repo,
ignoring comments and key order, and lists the paths that differ. It leaves out
the live values because this repo's Actions logs are public: look those up in the
Firebase console.

If the daily check reports drift, look at the live rules in the Firebase console.
Put any edit worth keeping in a PR, then run the workflow with
`environment: staging` and `action: deploy`.

GitHub turns off scheduled workflows in a public repo after 60 days without
activity, which stops the daily check until someone re-enables it.

## Deploying to production

Merging to `main` puts the app's code in production straight away, but not the
rules, so order the two:

- **Rules that new code needs** (new access): merge them in their own PR and
  deploy them to production before merging the code.
- **Rules that remove access:** deploy them after the code that stopped using it
  is live.

Then, for each deploy:

1. Confirm the staging deploy passed and the app works on
   `staging.budget.reedmartz.com`.
2. Run the workflow with `environment: production` and `action: check`, and
   approve it, to see which paths will change. A failed run here means the rules
   differ, which is expected before a deploy.
3. Run it again with `action: deploy` and approve it.

To undo a change, revert its PR and deploy again. Always start a new
run: re-running or approving an old one deploys the rules from that run's commit.
First reject or cancel any production run still waiting for approval, because a
new run of the same action can stay pending behind it.

## Deploying by hand

If the workflow is unavailable or not set up yet, use the Firebase CLI from an
up-to-date checkout of `main`, signed in as a project owner. It reads the rules
path from `firebase.json`:

```bash
pnpm dlx firebase-tools@15.39.0 login
pnpm dlx firebase-tools@15.39.0 deploy --only database --project personal-budget-staging-a99af
```

For production, use `--project personal-budget-7d028`.

## Credentials

The workflow stores no secrets. GitHub gives each run a signed identity token,
and Google exchanges it for a five-minute access token through Workload Identity
Federation. Each project trusts only this repository, on `main`, in that
project's own GitHub environment, so a staging run cannot reach production.

The service account's role holds only the two Realtime Database permissions
below, but that still includes the data: Firebase has no permission for rules
alone. `firebasedatabase.instances.update` is the only one that can read or
change rules, and it also
[grants read and write access to the data](https://firebase.google.com/docs/projects/iam/permissions).
This is why every production run needs approval, including a check, and why
production is not checked on a schedule.

## One-time setup

Do this for each project. Until staging is set up, every staging run fails at
the sign-in step. Set up the GitHub environment first, so production never
accepts an unapproved run.

1. In **Settings → Environments**, create `rules-staging` and
   `rules-production`. GitHub creates a missing environment, unprotected, the
   first time a run names it, so check the settings even if they already exist.
   Limit both to the `main` branch under **Deployment branches and tags**. On
   `rules-production`, also add yourself as a **required reviewer** and leave
   **Prevent self-review** off.

2. In [Cloud Shell](https://shell.cloud.google.com), as a project owner, set the
   project's values. For staging:

   ```bash
   PROJECT_ID=personal-budget-staging-a99af
   PROJECT_NUMBER=655402175210
   GITHUB_ENVIRONMENT=rules-staging
   ```

   For production:

   ```bash
   PROJECT_ID=personal-budget-7d028
   PROJECT_NUMBER=246158824634
   GITHUB_ENVIRONMENT=rules-production
   ```

3. In the same shell, create the role, the service account and the trust. The
   number in the attribute condition is this repository's GitHub ID.

   ```bash
   SERVICE_ACCOUNT="github-database-rules@${PROJECT_ID}.iam.gserviceaccount.com"
   POOL="projects/${PROJECT_NUMBER}/locations/global/workloadIdentityPools/github"

   gcloud services enable iam.googleapis.com iamcredentials.googleapis.com \
     sts.googleapis.com --project="$PROJECT_ID"

   gcloud iam roles create databaseRulesDeployer --project="$PROJECT_ID" \
     --title="Database rules deployer" \
     --permissions=firebasedatabase.instances.get,firebasedatabase.instances.update

   gcloud iam service-accounts create github-database-rules --project="$PROJECT_ID"

   gcloud projects add-iam-policy-binding "$PROJECT_ID" --condition=None \
     --member="serviceAccount:${SERVICE_ACCOUNT}" \
     --role="projects/${PROJECT_ID}/roles/databaseRulesDeployer"

   gcloud iam workload-identity-pools create github --project="$PROJECT_ID" \
     --location=global

   gcloud iam workload-identity-pools providers create-oidc personal-budget \
     --project="$PROJECT_ID" --location=global --workload-identity-pool=github \
     --issuer-uri="https://token.actions.githubusercontent.com" \
     --attribute-mapping="google.subject=assertion.sub" \
     --attribute-condition="assertion.repository_id == '1214739350' && assertion.ref == 'refs/heads/main'"

   gcloud iam service-accounts add-iam-policy-binding "$SERVICE_ACCOUNT" \
     --project="$PROJECT_ID" --role=roles/iam.workloadIdentityUser \
     --member="principal://iam.googleapis.com/${POOL}/subject/repo:rmartz/personal-budget:environment:${GITHUB_ENVIRONMENT}"

   echo "GCP_WORKLOAD_IDENTITY_PROVIDER=${POOL}/providers/personal-budget"
   echo "GCP_SERVICE_ACCOUNT=${SERVICE_ACCOUNT}"
   ```

   A new service account can take a minute to become visible. If a binding
   command says it does not exist, run that command again.

4. Add the two printed values to the matching GitHub environment as environment
   **variables**. They are identifiers, not secrets.

5. Run the workflow with `action: check` for that project. Any result other than
   an authentication or permission error means the setup works.
