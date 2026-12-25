# Moodboard Reflections

Start with [How it works](docs/HOW-IT-WORKS.md), look up a [data field](docs/DATA-DICTIONARY.md), or find a [component and its props](docs/COMPONENTS.md).

Before adding or renaming code, read the [naming conventions](docs/NAMING-CONVENTIONS.md).

## Step 0 — inspect your channels

Use Node.js 25.8 or newer. No packages are required.

1. Copy `.env.example` to `.env.local` if the local file is missing.
2. Set `ARENA_TOKEN` to a [personal access token](https://www.are.na/developers) with read access. Keep this file private.
3. Run `node --env-file=.env.local scripts/inspect.mjs` from this directory.

The script prints your connections by channel, skipping nested channels. Each import discovers your channels automatically. To limit imports, set `ARENA_CHANNEL_SLUGS=typography,illustration` with your preferred slugs. Leave it blank for discovery. The legacy `ARENA_CHANNEL_SLUG` applies only when the plural setting is absent. Missing previews appear as null. Output can include private URLs. Nothing is imported or saved. Weekly import starts in Step 1.

## Step 1 — Board

The Board keeps the original week status and tracks reflection progress separately.

Use Node 25.8 or later. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. Use the settings above.

The grid opens on the current Monday–Sunday week in America/Los_Angeles. Use the arrows or open **Browse weeks** to select a saved week or date. Beside the pin count, **Check for new pins** counts missing Are.na blocks without changing the board. Click **Import week** to fetch blocks you connected to the configured channels during that week. Each block appears once per week, even across channels. Reimporting an unfinished week hides pins outside the current results while preserving their notes. Completed weeks are locked against reimports. Opening a week reads local data. Reimport unfinished weeks to apply new channel settings.

### Browser storage and backups

The board saves each week in IndexedDB on this browser and origin. Use the same protocol, hostname and port to reopen it. A new Vercel deployment on the same domain can read existing weeks. Preview domains, other devices and other browser profiles have separate histories. Private browsing, eviction or clearing site data can remove your history.

Version 2 reads older databases and version 1 JSON backups automatically. Use **Data & backup → Export JSON** to keep a private copy. **Import JSON** validates a versioned file and replaces all weeks after confirmation. Export before switching sites or browsers. The displayed size estimates the JSON payload. The last export date records a download request, not whether the file was retained.

For existing local SQLite boards, run `node scripts/export-sqlite.mjs` from the repo. Import the resulting private `data/friday-*.json` file on the desired site. The script opens SQLite read-only. No history is bundled in the app.

The server uses ARENA_TOKEN to fetch pin metadata. Protect the deployment before adding a personal token. Anyone with site access can request imports from the configured channels. Previews load from remote URLs and may expire. Backups contain private links and notes, with no image files or API token.

## Step 2 — Reflection preview

Select a week with pins, then **Start reflection**. Back and Next save your position in IndexedDB. Exit returns to that week. **Resume reflection** continues from the saved screen.

## Step 3 — Sort

Select pins in Canvas or Grid and group them. A pin can belong to several groups. Exit saves progress so you can resume the same board.

## Step 4 — Prioritize groups and pins

Prioritize groups, name them, then prioritize pins within each group. With three or more options, choose three. With two, choose one or both. With one, choose it to continue.

Click again to remove a priority. Choice order sets the rank. Removing a group's priority clears its prioritized pins. A pin prioritized in multiple groups needs only one reflection.

## Step 5 — Annotate

Review each prioritized pin in rank order. Answer all three written prompts and select Yes or No. Yes requires specifics. Choosing No clears the specifics. Drafts save to IndexedDB after a short pause. Back and Exit save immediately, even for incomplete answers. Next requires a complete answer and opens the takeaway screen after the final pin.

## Step 6 — Takeaway and completion

Write your takeaway and choose **Complete week** to save it and return to the Board. The draft autosaves. Back and Exit save immediately. Open **Summary** on the Board to read your takeaway, integration decisions and annotated pins by category.

## Step 7 — Review past weeks

Use **Saved weeks** to jump to an imported week, or use the arrows or date picker. Completed weeks have two views. **All pins** marks prioritized pins and includes Miscellaneous. **Summary** shows the takeaway, integration decisions, and annotated pins grouped by priority group. Switching between completed weeks keeps the selected view. Unfinished weeks open on the grid with Start or Resume.

## Simulate a reflection locally

With `npm run dev` running, open [the simulation](http://127.0.0.1:3000/reflection/simulate).
Select one or more saved weeks and choose **Start simulation**. The latest week is preselected.
Combined runs keep the newest occurrence of each pin. **Change weeks** discards the run.
Direct links accept repeated dates, for example `?week=2026-12-14&week=2026-12-07`.
Empty weeks use three sample pins. Each run starts with unsorted pins and blank answers.
Progress lives in the tab, including completion. Reload to start over. Production returns 404.

## Project structure

- `app/page.tsx`, `app/reflection/page.tsx` and `app/reflection/simulate/page.tsx` define the three routes.
- Each route keeps its UI in `_components/` and supporting logic in `_lib/` where needed. Shared components and logic live in `app/_components/` and `app/_lib/`.
- `scripts/` contains the channel inspection and SQLite export utilities. Run them from the repository root.
- `tests/` mirrors the application folders. Workflows spanning several screens live in `tests/e2e/`.

## Running tests

- `npm test` runs the Node unit and integration tests.
- `node --test tests/_lib/import-pins.test.ts` runs the import tests alone.
- `npm run test:browser` runs Playwright with installed Google Chrome. It starts the development server or reuses one on port 3000.
- `npm run test:browser -- tests/e2e` runs only the end-to-end workflows.

To use a server on another port, run `TEST_ORIGIN=http://127.0.0.1:3014 npm run test:browser` with that server already running.
