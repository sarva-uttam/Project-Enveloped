# Customer accounts: setup and operation (first milestone)

Prepared 30 November 2026 on branch `review/account-infrastructure` (draft PR, stacked on PR #24). **For review:
nothing is merged, deployed or approved, and no hosted service has been created.**

## What exists

| Part | Where | What it does |
| --- | --- | --- |
| Database, access rules, private photo bucket | `supabase/migrations/20261130120000_accounts.sql` | Profiles, saved designs, owner role, public business settings; row-level security so each customer reaches only their own data |
| Photo checking and cleaning | `supabase/functions/profile-photo/` and `supabase/functions/_shared/photo.ts` | The only way pictures reach storage: checks the sign-in, type, size, JPEG structure and exact size (512 × 512 or 1500 × 500), removes camera and location details, replaces or removes the old file |
| Local service settings | `supabase/config.toml`, `supabase/templates/sign-in-code.html` | Website address, email sign-in codes (10 minutes), two-step sign-in for the owner. Services the milestone doesn't use are switched off |
| Website account layer | `website/src/account/backend.ts`, `supabase-backend.ts`, `session.ts` | Sign-in state, session refresh and expiry, saved-design sync |
| Screens | `website/src/views/sign-in.ts`, `account-live.ts`, `owner.ts` | Sign-in with code, real profile, settings and picture uploads, the owner's business settings |
| Public business settings on the site | `website/src/config/public-settings.ts` | Reads the owner's public values after start-up. `website/.env` stays the fallback |

Accounts switch on only when `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` are set. Without them, as in
today's production build, the site behaves exactly as before: "Signing in is not available yet", with device saving
only.

## Run it on this PC (no hosted service, no cost)

**Needs:** Docker Desktop with WSL integration for Ubuntu. It is already installed; switch it on as follows.
1. Open Docker Desktop in Windows.
2. Go to Settings → Resources → WSL integration, turn on Ubuntu, then Apply & restart.
3. Check it in Ubuntu with `docker run --rm hello-world`.

The Supabase command-line tool is already installed (`supabase --version`).

```bash
cd ~/projects/Project-Enveloped
supabase start                         # first run downloads the service images (a few GB, once)
cd website
node tools/local-account-env.mjs       # points the development server at the local service
npm run dev                            # http://127.0.0.1:5190/account/sign-in
```

- **Sign-in emails** are caught locally: open http://127.0.0.1:54324 to read the code. Nothing is really sent.
- **Full local check:** `OUT=docs/evidence/account-infrastructure-2026-11-30 node e2e/account-stack.mjs`
- **Stop the local service:** `supabase stop` (project folder).
- **Switch accounts off again for development:** `node tools/local-account-env.mjs --off`

`tools/local-account-env.mjs` writes `website/.env.development.local`, which is local only: Git ignores it and
`npm run build` never reads it. The local server key is never written to a file.

### Make yourself the owner (local)

1. Sign in once on the website with your email.
2. Run:

```bash
cd ~/projects/Project-Enveloped
psql "postgresql://postgres:postgres@127.0.0.1:54322/postgres" \
  -c "insert into public.owner_accounts (user_id) select id from auth.users where email = 'YOUR-EMAIL' on conflict do nothing;"
```

3. Open `/account/owner`. You are asked to set up two-step sign-in with an authenticator app first, and then you see
   the business settings.

Nobody can do this from the website: the `owner_accounts` table accepts no writes from customers.

## Checking without Docker

- `npm test` runs the real migration in an in-process Postgres (PGlite) against a small copy of Supabase's `auth`
  and `storage` schemas (`tests/db-policies.test.ts`, 18 checks). It also runs the photo checks against real JPEGs
  (`tests/photo-processing.test.ts`).
- `VITE_ACCOUNT_BACKEND=memory npx vite --port 5191` plus `node e2e/account-ui.mjs` checks the screens with a
  development-only stand-in. The stand-in proves nothing about security and never ships.

## Going live later (after the owner's decisions)

Nothing below has been done; each step needs your approval first.
1. **Create the project:** create a Supabase project in the chosen region and plan.
2. **Apply the database setup:** link it with `supabase link` and apply the migration with `supabase db push`.
3. **Install the photo function:** `supabase functions deploy profile-photo`. Set the function setting
   `ALLOWED_ORIGINS` to the website address.
4. **Sign-in settings:** in Authentication settings:
   - set the site address and the redirect list to `https://<domain>/account/sign-in`;
   - make sign-in codes last 10 minutes;
   - turn on the authenticator app for two-step sign-in.
5. **Sign-in emails:** connect an email sender (custom SMTP), using the sender details from your chosen email service.
   Paste the code template from `supabase/templates/sign-in-code.html` into both the "Magic link" and "Confirm signup"
   emails. Set an hourly email limit that suits launch.
6. **Website settings:** set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` in the hosting provider's
   build settings. These two are public by design.
7. **Owner account:** sign in, add your account to `owner_accounts` (SQL editor), then set up two-step sign-in.

**Never** put the service-role or secret key in the website, in any `VITE_` setting, in Git or in chat. It belongs only
in Supabase itself, which hands it to the photo function automatically.

## Customer projects (owner-managed, 1 December 2026)

- **Database:** `supabase/migrations/20261201120000_projects.sql`. On a local stack that already has the accounts
  migration, apply it with `supabase migration up` (keeps existing local test accounts), then reload the API schema
  if needed (`notify pgrst, 'reload schema'`).
- **Owner screens:** Account → Settings → Owner tools (`/account/owner`). The owner signs in, confirms the
  authenticator code, then creates a project for an existing customer account by its exact email (manual assignment;
  form responses are never linked automatically), chooses a catalogue design or Custom design, and sets the title,
  stage, a short customer-visible update, an optional target date and an internal note. Projects are archived, never
  deleted. Business settings moved to `/account/owner/settings`.
- **Customers** see only their own projects in My invitations (one status, one action) and on the project page (the
  current update, target date and stage changes). They never receive internal notes, who made a change, or anyone
  else's projects, and cannot change anything.
- **Stale edits:** every owner save carries the version it was based on; if the project changed since, the database
  refuses it and the screen offers the latest version.
- **Checks:** `tests/db-projects.test.ts` (database rules, no Docker) and `e2e/account-projects.mjs` (local stack).

## Quotes, payments, previews and revisions (2 December 2026)

- **Database:** `supabase/migrations/20261202120000_quotes_payments_previews.sql` (apply with `supabase migration up`).
  Adds a private storage bucket `project-previews` (JPEG, PNG or WebP, up to 5 MB; no public address).
- **No calculator.** The owner types the final total. The database stores money in minor units (cents), splits it into
  the approved upfront part (40%, rounded half up to the nearest cent) and the balance (total minus upfront). Public
  pages and customer screens show exact amounts only, never the percentage.
- **Quotes:** private drafts, issue (immutable; a new version supersedes an open one), withdraw, optional validity date
  (expired quotes cannot be accepted). The customer accepts or declines one exact issued version, once; the decision
  and its time are recorded. Issuing sends no email; the owner tells the customer.
- **Payments:** recorded manually after a quote is accepted, in the agreed currency, once per submission. Mistakes are
  reversed with a reason (the record stays). Customers see only paid and remaining amounts; overpayments are shown.
- **Previews:** owner-uploaded images, one version at a time. The customer approves a specific version or sends one
  consolidated change request. A change request opens a revision round: the first is included; further rounds wait for
  a separately agreed quote, unless the owner marks the request as a free correction. Sharing the next preview fulfils
  open rounds. Approval never carries over to a newer version. Nothing changes the project stage automatically.
- **Checks:** `tests/db-commerce.test.ts` (database rules, no Docker) and `e2e/account-commerce.mjs` (local stack).

## Photos: what is kept

- **The original stays on the device.** The editor crops and re-encodes on the device, and only the cropped JPEG is
  sent. The original exists only in the browser's memory while the editor is open, and is released when the editor
  closes or the page changes.
- **Nothing temporary on the server.** The function checks the upload in memory and writes only the cleaned result.
  If saving the profile fails afterwards, the new file is deleted again, and the previous file is deleted when it is
  replaced.
- **The cost:** a saved picture can be replaced or removed, but not re-positioned later without choosing the photo
  again.
- **Access:** pictures sit in a private bucket. They are shown through signed addresses that last one hour, only to
  their owner.

## Decisions still needed (none block local work)

See `docs/project/OPEN-DECISIONS.md` (Accounts) for the full list. In short:
- the provider, region and plan;
- the email sender;
- the sign-in method;
- retention and deletion rules.
