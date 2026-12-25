# AGENTS_UPGRADES.md: CalmDo upgrades

## Starting point
The work in `AGENTS.md` is meant to be complete. All its working rules, security rules and design rules still apply. This file adds features.

**Before changing anything:** run lint, typecheck, tests and build, and check the live app. Report anything missing or broken, and fix it first.

## Rules for upgrades
- Build one batch at a time. Test, deploy and stop for the human after each.
- Use additive database migrations that keep existing data. Test on a non-production database first.
- Every new table and action needs ownership checks and a two-account test.
- Calm first: keep the main screen as simple as it is now. Put new tools behind a "Help me" button or a menu, and let users turn extras off.
- No guilt, streaks, scores, nagging or lost rewards.
- No AI or paid services. Ask before adding a dependency.
- Store times in UTC. "Today" means the user's local date.

## Data changes
- `items`: add `deleted_at`, `done_at`, `due_date` (date), `leave_at`, `travel_minutes`, `snoozed_until`, `shelved_until` (date), `today_date` (date), `energy` (`low`|`medium`|`high`, null), `guess_minutes`, `spent_seconds`, `resume_note` (max 200)
- `lists`: add `deleted_at`, `kind` (`normal`|`inbox`|`checklist`)
- `steps`: id, item_id, title, done, position
- `completions`: id, user_id, item_id (null on delete), completed_at
- `recordings`: id, user_id, item_id (unique), mime_type, audio (bytea)
- `user_settings`: user_id, theme, show_garden, show_pip

Deleted lists and items, and items inside deleted lists, must be hidden from every query, count and reminder. Backfill `done_at` for existing done items, but do not count them as done today.

## Batch 1: forgiving basics
- **Undo** (about 10 seconds) after Done, Delete, Clear completed and list delete, using soft delete. Keep the existing list-delete confirmation.
- **Filters:** All, Open, Done. The open count ignores the filter.
- **Clear completed:** clears done items in the current list.
- **Due dates:** past-due open items get an icon and "Past due" in a gentle style. No red.
- **Dark mode:** system, light or dark. Check contrast, including tags.
- **Accessibility:** all actions work by keyboard, controls have labels, dialogs trap and return focus, Undo and errors are announced, reduced motion is respected. Undo must not disappear while focused.

## Batch 2: Google sign-in
- Use Better Auth's Google provider. Keep email and password.
- Human setup: a Google OAuth client, redirect URIs for local and production, and `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET`.
- Existing emails are unverified, so do **not** link accounts automatically by matching email. That could let someone who pre-registered an address share the real owner's account. Read the current account-linking docs and disable implicit linking. Offer "Connect Google" to signed-in users.
- Show a clear message when an email already has a password account.
- Test new user, returning user, cancelled sign-in and existing email.

## Batch 3: getting started
- **Tiny steps:** split an item into steps; Focus mode shows only the first open one.
- **I'm stuck:** ask "What is one tiny first action?" and add it as the first step.
- **Just 5 minutes:** a timer in Focus mode. At the end offer "Stop here" or "Keep going". Both are fine.
- **Energy match:** optional energy per item. Filtering by energy still includes unrated items.
- **Pick for me:** pick one random open item that matches the chosen energy, with "Pick another".
- **Body double:** quiet "Working with you" screen with a timer and an end check-in. It is not a video call or a real person; do not imply one.

## Batch 4: less overwhelm
- **Three for today:** choose up to 3 items and hide the rest, with "Show all". Enforce the limit on the server.
- **Not now shelf:** hide an item until a chosen date. It returns on that day, and can be restored sooner.
- **Fresh start:** one tap moves all past-due items to the shelf until tomorrow and clears their due dates. Undo restores both.
- **Brain dump:** type or speak many thoughts, one per line or pause. Save them to an Inbox list, then sort one card at a time: keep (choose list and tag), shelf or delete. Leaving midway loses nothing.
- **3 done today:** show the real number from `completions`. Marking an item not done removes its completion.

## Batch 5: noticing time
- **Shrinking circle:** used by all timers, with a text alternative. Calculate from timestamps so background tabs stay accurate.
- **Guess vs. actual:** optional guess, then compare with time spent in timers. Label it "time timed", and never call a longer time a failure.
- **Leave-by reminders:** from appointment time and travel plus preparation minutes, show "Start getting ready at 2:30".
- **Snooze:** 10 minutes, 1 hour or tomorrow at 9:00.

## Batch 6: remembering
- **Where was I?** On Pause, offer a one-line note and show it on return.
- **Recorded reminders:** record up to 30 seconds with `MediaRecorder`, limit 500 KB, check size and type on the server, serve only to the owner. Support the formats of both Chrome and Safari. Allow replay and delete; delete the audio when the item is permanently removed. Fall back to computer speech.
- **Leaving-home checklist:** a reusable list (keys, charger, ID, editable) with "Reset for next time". Resetting adds no plants or completions.

## Batch 7: garden and whimsy
- **Growing garden:** one plant per completion. Deleting or clearing a finished task keeps its plant. Nothing wilts.
- **Pip the snail:** a small original character who lives in the garden. Pip slowly carries a tiny leaf across when you finish a task, naps beside the timer in Body double, and wears a paper hat on your third task of the day. Tapping Pip gives a short, kind line. Pip never blocks controls, makes sound unprompted or comments on unfinished tasks. Users can switch Pip off; with reduced motion, Pip stays still.

## Order rules
- Shelved items are excluded from Focus mode, Pick for me and reminders.
- Focus mode uses Three for today when set, then the existing order. A manual pick overrides it.
- A snooze replaces the next reminder time without changing due or appointment dates.
- Reminders still work only while the app is open. Say so.

## Done when (each batch)
- [ ] New and old tests pass
- [ ] Two-account test covers the new data
- [ ] Works live on phone and desktop, in light and dark mode
- [ ] Keyboard check passes
- [ ] README and known issues are updated

If time runs short, ship the finished batches and leave the rest out of the interface.
