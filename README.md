# CalmDo

CalmDo is a calm, ADHD-friendly to-do web app with user accounts. It has lists, tasks with coloured tags, a one-task-at-a-time Focus mode, browser voice input, and reminders that pop up while the app is open.

## What was built

- **Accounts:** sign up, log in and log out with email and password via Better Auth. Sessions live in secure cookies and survive refresh until logout or expiry. Signed-out visitors are redirected to `/login`. Clear messages cover empty fields, wrong credentials, duplicate accounts and rate limiting.
- **Lists:** create, rename and delete lists (with confirmation). A user only ever sees their own lists; another user's list returns "Not found". Each list shows its open-task count.
- **Items:** add, edit, delete, mark done and not done. Done items are struck through and moved to the bottom. Each task has a tag: **Urgent** (red), **Today** (yellow) or **Later** (green) — the word is always shown with the colour.
- **Focus mode:** shows one open task from all lists in large text with **Done** and **Skip for now**. Ordering is: never-skipped first, then oldest skip; then red, yellow, green; then earliest reminder; then oldest item.
- **Voice add:** browser speech recognition (`en-NG`) puts words into the task input for review and never auto-saves. The button is hidden when speech recognition is unsupported.
- **Reminders:** while the app is open, it checks every 5 seconds across all lists, shows a pop-up, tries to speak the task, then sets `reminded_at`. Missed reminders are shown on the next visit. Changing `remind_at` clears `reminded_at`. Times are stored in UTC and displayed in local time. Reminders are open-task only, and the pop-up works even if speech is blocked.
- **Design:** off-white background, dark text, one dark blue for buttons, red/yellow/green reserved for tags. 18px base text, at least 44px touch targets, visible focus outlines, labelled controls, loading/empty/error states, and retry-friendly forms that keep typed text on failure.
- **Forgiving basics (upgrade batch 1):**
  - **Undo:** Done, Delete, Clear completed and list delete offer a 10-second **Undo** using soft delete. Undo pauses while focused, is announced, and shows a retry if it fails. List delete still asks for confirmation.
  - **Filters:** All, Open and Done on each list. The open count ignores the filter.
  - **Clear completed:** clears done tasks in the current list, with undo.
  - **Due dates:** optional due date on tasks. Past-due open tasks show an icon and “Past due” in a gentle neutral style (no red).
  - **Dark mode:** System, Light or Dark in the header, saved per user. Tags and controls have dark-mode contrast.
  - **Accessibility:** keyboard actions, labelled controls, focus trap and focus return in the reminder dialog, announced undo and errors, and reduced-motion support.
- **Google sign-in (upgrade batch 2):** "Continue with Google" on the log-in and sign-up screens, plus "Connect Google" on the new Account page for signed-in users. Email and password still work. Automatic account linking by matching email is disabled because existing emails are not verified; a Google sign-in that matches a password email is rejected with a clear message. Google buttons are hidden when `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` are not set.
- **Tests:** ownership, signed-out actions, validation, soft delete and undo, two-account batch 1 actions, focus ordering, reminder state, theme isolation, Google provider config, new/returning/cancelled/existing-email Google flows, and action flows.

## Honest limitations

- **Reminders only fire while the app is open in a browser tab.** They do not fire when the app is closed or when no CalmDo tab is open; missed reminders appear the next time the app is opened. There are no push notifications, emails or service workers.
- **Voice input depends on the browser.** It uses the Web Speech API (`en-NG`) where available and is hidden otherwise. Speech recognition may use the browser vendor's online service.
- **Spoken reminder audio may be blocked** until the user has interacted with the page. The pop-up is the source of truth and works without sound.
- **No email verification or password reset** in this challenge build, as scoped.

## Stack and hosting

- Next.js 16 (App Router) with TypeScript and React 19
- PostgreSQL on Neon
- Drizzle ORM and Drizzle migrations (`drizzle/` committed)
- Better Auth (email and password, database-backed rate limiting)
- Zod for input validation
- Plain CSS global variables plus CSS Modules
- Vitest for tests, GitHub Actions for CI
- Vercel for hosting

## Local setup from a fresh clone

Prerequisites: Node.js 22+, PostgreSQL (local or a Neon connection string), npm.

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create local environment files. Copy `.env.example` to `.env` (or `.env.local`) and fill in:

   ```bash
   DATABASE_URL=postgres://USER:PASSWORD@HOST:PORT/DATABASE
   TEST_DATABASE_URL=postgres://USER:PASSWORD@HOST:PORT/TEST_DATABASE
   BETTER_AUTH_SECRET=<at least 32 random characters>
   BETTER_AUTH_URL=http://localhost:3000
   SEED_EMAIL=judge@example.com
   SEED_PASSWORD=<at least 8 characters>
   GOOGLE_CLIENT_ID=<optional Google OAuth client ID>
   GOOGLE_CLIENT_SECRET=<optional Google OAuth client secret>
   ```

   Google sign-in is optional for local work. Leave `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` empty to hide the Google buttons. To use it, create a Google OAuth web client in Google Cloud Console and add these Authorized redirect URIs:

   - `http://localhost:3000/api/auth/callback/google`
   - `https://<your-production-domain>/api/auth/callback/google`

   Set `BETTER_AUTH_URL` to the matching origin (`http://localhost:3000` locally, the public HTTPS URL in production) so the callback URI matches.

   `DATABASE_URL` is your development database. `TEST_DATABASE_URL` is a separate test database; tests only ever use `TEST_DATABASE_URL`. Do not commit `.env*` files (only `.env.example` is tracked).

   Generate a secret with `openssl rand -hex 32` or `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`.

3. Apply migrations to development and test databases:

   ```bash
   npm run db:migrate
   DATABASE_URL="$TEST_DATABASE_URL" npm run db:migrate
   ```

4. Seed the judges' account (safe to run twice; it will not create duplicate users, lists or items):

   ```bash
   npm run db:seed
   ```

5. Start the app:

   ```bash
   npm run dev
   ```

   Open <http://localhost:3000>. You will be redirected to `/login`.

6. Run the checks:

   ```bash
   npm run lint
   npm run typecheck
   npm test
   npm run build
   ```

   `npm test` requires `TEST_DATABASE_URL` and a migrated test database. It never uses `DATABASE_URL` or production.

Useful scripts:

| Script | Purpose |
| --- | --- |
| `npm run dev` | Start Next.js in development |
| `npm run build` / `npm start` | Production build and serve |
| `npm run lint` | ESLint |
| `npm run typecheck` | TypeScript check |
| `npm test` | Vitest suite against `TEST_DATABASE_URL` |
| `npm run db:generate` | Generate Drizzle migrations from schema |
| `npm run db:migrate` | Apply migrations to `DATABASE_URL` |
| `npm run db:seed` | Create/update the judges' demo account and list |

## Database and migrations

Better Auth owns its tables (`user`, `session`, `account`, `verification`, `rate_limit`) and they were generated with the Better Auth CLI. CalmDo adds `lists` and `items` in `src/server/db/schema.ts`; `items.list_id` and `lists.user_id` cascade on delete, and both `lists.user_id` and `items.list_id` are indexed.

The upgrades migration (`drizzle/0001_upgrades_data_model.sql`) is additive and keeps existing data. It adds soft-delete, done-time and future-feature columns on `items` and `lists`, plus `steps`, `completions`, `recordings` and `user_settings`. It backfills `done_at` from `created_at` for items that were already done and does not count them as done today. Deleted lists and items, and items inside deleted lists, are hidden from all queries, counts and reminders. Batch 1 uses soft delete, due dates, `done_at`/`completions` bookkeeping and `user_settings.theme`; the other columns and tables are ready for the later batches.

Apply migrations to production as a deliberate step **before** releasing code that depends on them:

```bash
DATABASE_URL="<production url>" npm run db:migrate
```

## Security model

- Every data function takes the user ID from the server session, never from the client. Every read and write checks ownership; item access is checked through the parent list.
- Another user's list or item returns **Not found**.
- Server actions are public endpoints: each checks the session first, then validates input with Zod.
- `src/proxy.ts` (Next.js 16 proxy) only redirects based on a session cookie for convenience; it is not the security boundary. The app layout, pages, data layer and actions enforce access.
- Better Auth handles password hashing, sessions, cookies and CSRF protection. Auth rate limiting is enabled with database storage (`rate_limit` table) and custom rules for sign-in/sign-up.
- No `dangerouslySetInnerHTML` is used; React escapes user text.

## Deployment (Vercel + Neon or Supabase)

1. Create a Neon project (or a Supabase project) with separate dev, test and production databases/branches.
2. Create a Vercel project linked to the GitHub repository.
3. Add the environment variables from `.env.example` in Vercel, with the production Postgres URL as `DATABASE_URL` and the public HTTPS URL as `BETTER_AUTH_URL` (for example `https://accords-tasks.vercel.app`). Do not put `sslmode=no-verify` in the production `DATABASE_URL`. If `BETTER_AUTH_URL` is missing, the app uses the Vercel production URL when it is present, or `http://localhost:3000` elsewhere. If sign-in fails with `Invalid origin: <url>` in the Vercel logs, add that origin to `BETTER_AUTH_TRUSTED_ORIGINS` (comma-separated list of origins) or set `BETTER_AUTH_URL` to it. If the database password contains special characters (`@`, `/`, `&`, `#`, `:`, `%`), percent-encode them in the URL (for example `@` becomes `%40`, `/` becomes `%2F`, `&` becomes `%26`). A raw `@` in the password makes the app connect to a wrong host and fail with `ENOTFOUND`.
4. Run `DATABASE_URL="<production url>" npm run db:migrate` against production before deploying the code that needs the schema.
5. Deploy, then run the seed locally against production if the judges' account should exist there (`DATABASE_URL="<production url>" npm run db:seed`).

CI (`.github/workflows/ci.yml`) runs migrations, lint, typecheck, tests and build against a PostgreSQL service container.

## Known issues

- Reminders require an open app tab; closing the app stops checks. Missed reminders show on the next visit.
- Browser speech recognition availability and accuracy vary by browser and may require microphone permission and network access.
- Browser speech synthesis can be blocked until the user interacts with the page; the reminder pop-up still appears.
- The seed script does not change the password of an already-existing seed account. Delete or update that user if you rotate `SEED_PASSWORD` after the first seed.
- Google sign-in needs a Google OAuth client and the two env vars above. Without them the Google buttons are hidden. Existing email accounts are not linked automatically; users must log in with their password and choose Connect Google.
- Upgrade batches 3 to 7 are not built yet and are not shown in the interface: tiny steps, timers, energy match, body double, Three for today, shelf, fresh start, brain dump, shrink circle, guess vs. actual, leave-by reminders, snooze, resume notes, recorded reminders, leaving-home checklist, garden and Pip. The database columns and tables for them exist but the UI does not expose them.
- Dark mode follows the server-saved theme; before hydration on a very slow connection the page uses the last server theme, which is set in the server HTML.
- Drag-to-reorder, sharing and password reset are not included.
- Do not add `sslmode=no-verify` to a production `DATABASE_URL`: it disables certificate checks. If your host intercepts TLS, fix the trusted certificate store instead. The safer `uselibpqcompat=true&sslmode=require` form keeps verification on.
