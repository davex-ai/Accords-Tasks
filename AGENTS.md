# AGENTS.md: CalmDo

## Mission
Build and deploy CalmDo, a calm, ADHD-friendly to-do web app with user accounts, for the ATF warm-up challenge. It must work on a public HTTPS URL. A feature that fails on the live URL counts as missing.

Priority: **security and required features > CalmDo features > stretch goals.**

## Working rules
- Work through the phases in order. Finish each phase's check before starting the next.
- Run `npm run lint`, `npm run typecheck`, `npm test` and `npm run build` before every commit.
- Commit small, working changes.
- Read the current official docs before configuring a library. Do not rely on memory for APIs or CLI commands. Commit the lockfile.
- Never commit secrets or print them in logs.
- Ask the human before adding a paid service, a new major dependency or a feature not listed here.
- If a step needs the human (accounts, keys, approvals), say exactly what you need and wait.
- Never report something as working unless you ran it.

## Stack
- Next.js (App Router) with TypeScript
- Postgres on Neon
- Drizzle ORM and migrations
- Better Auth (email and password)
- Zod for input validation
- Plain CSS (CSS Modules plus global variables)
- Vitest for tests, GitHub Actions for CI
- Vercel for hosting

## Human setup
Ask for these when needed: a GitHub repo, a Neon project (separate dev, test and production databases or branches) and a Vercel project.

Environment variables, listed with empty values in `.env.example`:

    DATABASE_URL=
    BETTER_AUTH_SECRET=
    BETTER_AUTH_URL=
    TEST_DATABASE_URL=
    SEED_EMAIL=
    SEED_PASSWORD=

`.env*` is git-ignored, except `.env.example`.

## Structure

    src/app/(auth)/login, signup
    src/app/(app)/lists, lists/[listId], focus
    src/app/api/auth/[...all]/route.ts
    src/components/
    src/server/db/        schema, client
    src/server/auth.ts
    src/server/data/      ALL list and item queries
    src/server/actions/   validate input, call data functions
    src/lib/              task order, voice, reminders
    scripts/seed.ts
    tests/

UI code never queries the database directly.

## Data model
Better Auth owns its tables; generate them with its CLI.

`lists`: id (uuid), user_id (FK to user, cascade), name (1 to 80 chars), created_at

`items`: id (uuid), list_id (FK to lists, cascade), title (1 to 300 chars), done (default false), tag (`red` | `yellow` | `green`, default `yellow`), remind_at (timestamptz, null), reminded_at (timestamptz, null), skipped_at (timestamptz, null), created_at

Index `lists.user_id` and `items.list_id`.

## Security (non-negotiable)
1. Every data function takes the user ID from the server session, never from the client.
2. Every read and write checks ownership. For items, check through the parent list.
3. Another user's list or item returns "not found".
4. Server actions are public endpoints. Each one checks the session and validates input.
5. A proxy/middleware redirect is for convenience only. It does not replace checks 1 to 4.
6. Leave password hashing, sessions and cookies to Better Auth. Keep its CSRF protection on.
7. Enable auth rate limiting with database storage, since serverless memory is not shared.
8. No `dangerouslySetInnerHTML`.

## Required features
**Accounts**
- Sign up, log in, log out. No email verification for this challenge.
- Session survives refresh until logout or expiry.
- Signed-out visitors are redirected to `/login`.
- Clear messages for wrong credentials, duplicate account and empty fields.

**Lists**
- Create, rename, delete (with confirmation). Show only the user's own lists.

**Items**
- Add, edit, delete, mark done and not done.
- Done items are struck through and moved to the bottom.
- Each list shows its open-item count.

**General**
- Data is stored on the server and matches across devices.
- Works on a 360px phone screen and on desktop.
- A first-time user can sign up, create a list and tick an item without instructions.

## CalmDo features (after required features are live)
1. **Tags:** Urgent (red), Today (yellow), Later (green). Always show the word with the color.
2. **Focus mode:** one open task from all lists, in large text, with "Done" and "Skip for now". Order: never-skipped first, then oldest skip; then red, yellow, green; then earliest reminder; then oldest item.
3. **Voice add:** browser speech recognition, language `en-NG`. Put words in the input for the user to check; do not auto-save. Hide the mic if unsupported.
4. **Reminders:** while the app is open, check every few seconds across all lists. Show a pop-up, speak the task, then set `reminded_at`. Show missed reminders on the next visit. Changing `remind_at` clears `reminded_at`. Store UTC and display local time.

Voice and reminder code runs only in client components. Speech may be blocked until the user taps the page, so the pop-up must work without sound.

Be honest in the UI and README: reminders do not fire when the app is closed.

## Design
- Calm, uncluttered, one main action per screen.
- Off-white background, dark text, one dark blue for buttons.
- Red, yellow and green for tags only.
- Base text 18px or more, touch targets at least 44px, generous space.
- No flashing, busy animation or guilt messages.
- Keyboard accessible, visible focus, labelled controls, strong contrast.
- Every screen has loading, empty and error states. A failed save keeps the typed text and offers a retry.

## Phases
| Phase | Build | Done when |
|---|---|---|
| 1. Skeleton | Project, lint, CI, `.env.example`, deploy | Placeholder page is live on HTTPS |
| 2. Auth | Database, Better Auth, auth pages, protected routes | All account requirements pass on the live URL |
| 3. Lists | Schema, data layer, list screens | Lists work; a second account cannot access them |
| 4. Items | Item actions and counts | All item requirements pass on phone and desktop |
| 5. CalmDo | Tags, focus mode, voice, reminders, in that order | Each works live without breaking earlier phases |
| 6. Ship | Tests, seed, README | Final checklist passes |

Apply production database migrations as a deliberate step before releasing code that needs them.

If time runs short, cut from the end of the CalmDo features. Never cut security or required features.

## Tests
- User B cannot read, rename, delete, add to or edit anything belonging to user A.
- Signed-out calls to every action fail.
- Empty and too-long input is rejected.
- Deleting a list deletes its items.
- Focus ordering follows the rule above.

Tests use `TEST_DATABASE_URL` only, never production.

## Seed
`scripts/seed.ts` creates the judges' account from `SEED_EMAIL` and `SEED_PASSWORD` through Better Auth, with at least one list containing both done and open items. Running it twice must not create duplicates.

## README
Cover what was built, stack and hosting, local setup from a fresh clone (install, env, migrate, run, test), and known issues.

## Final checklist
- [ ] Live URL works in a private window and on a phone
- [ ] Same data appears on two devices
- [ ] Two-account access test passes
- [ ] No secrets in the repo or its history
- [ ] README setup works from a fresh clone
- [ ] Repo link shared with judges
- [ ] Test account works; the human sends its password with the submission
- [ ] Optional: demo video under 3 minutes

## Stretch goals (only after the checklist)
Filters and "clear completed", due dates with overdue highlight, dark mode, password reset, drag to reorder, list sharing.
