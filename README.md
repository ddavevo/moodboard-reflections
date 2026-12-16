# Friday reflection

## Step 0 — inspect your channels

Use Node.js 25.8 or newer. No packages are required.

1. Copy `.env.example` to `.env.local` if the local file is missing.
2. Set `ARENA_TOKEN` to a [personal access token](https://www.are.na/developers) with read access. Keep this file private.
3. Run `node --env-file=.env.local inspect.mjs` from this directory.

The script prints your connections by channel, skipping nested channels. Each import discovers your channels automatically. To limit imports, set `ARENA_CHANNEL_SLUGS=typography,illustration` with your preferred slugs. Leave it blank for discovery. The legacy `ARENA_CHANNEL_SLUG` applies only when the plural setting is absent. Missing previews appear as null. Output can include private URLs. Nothing is imported or saved. Weekly import starts in Step 1.

## Step 1 — Board

The Board keeps the original week status and tracks reflection progress separately.

Use Node 25.8 or later with built-in SQLite. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. Use the settings above.

The grid opens on the current Monday–Sunday week in America/Los_Angeles. Use the arrows or open **Browse weeks** to select a saved week or date. Beside the pin count, **Check for new pins** counts missing Are.na blocks without changing the board. Click **Import week** to fetch blocks you connected to the configured channels during that week. Each block appears once per week, even across channels. Reimporting an unfinished week hides pins outside the current results while preserving their notes. Completed weeks are locked against reimports. Opening a week reads local data. Reimport unfinished weeks to apply new channel settings.

Keep the ignored `data/` directory for the SQLite database and downloaded previews. If a preview cannot be cached the app tries the remote image, then a text card. This local preview has no passcode. Keep it on localhost or protect the deployment before adding a personal token.

### Vercel preview

With VERCEL=1, browsers load previews directly from the URLs supplied by Are.na. Expired or removed images may stop loading. SQLite still uses temporary storage on each function instance, so imports and reflections may disappear even during one session. Use a persistent volume on a single server or migrate to a shared database and object storage before relying on saves. Local data is not deployed.

## Step 2 — Reflection preview

Select a week with pins, then **Start reflection**. Back and Next save your position in SQLite. Exit returns to that week. **Resume reflection** continues from the saved screen.

## Step 3 — Sort

Select a category or type a name and click **Create & assign**. Each pin has one category. Choosing again replaces the assignment. Miscellaneous is always available. Choices save immediately. Next moves to the next pin and Back lets you revise a choice. Exit and resume return to the same pin. All pins must be assigned before the category selection opens.

## Step 4 — Narrow your choices

For both nonempty categories and pins within each chosen category, choose exactly three when at least three are available. With two, choose one or both. With one, select it to continue. Miscellaneous is excluded. If every pin is in Miscellaneous, use Back to assign at least one pin elsewhere.

Click again to deselect. Selection order sets rank. Each change saves immediately. Removing a category clears its picks. Moving a pin removes its priority. A category only loses its selection when emptied or deselected.

## Step 5 — Annotate

Review each prioritized pin in rank order. Answer all three written prompts and select Yes or No. Yes requires specifics. Choosing No clears the specifics. Drafts save to SQLite after a short pause. Back and Exit save immediately, even for incomplete answers. Next requires a complete answer and opens the takeaway screen after the final pin.

## Step 6 — Takeaway and completion

Write your takeaway and choose **Complete week** to save it and return to the Board. The draft autosaves. Back and Exit save immediately. Open **Summary** on the Board to read your takeaway, integration decisions and annotated pins by category.

## Step 7 — Review past weeks

Use **Saved weeks** to jump to an imported week, or use the arrows or date picker. Completed weeks have two views. **All pins** marks prioritized pins and includes Miscellaneous. **Summary** shows the takeaway, integration decisions, and annotated pins grouped by category. Switching between completed weeks keeps the selected view. Unfinished weeks open on the grid with Start or Resume.

## Simulate a reflection locally

With `npm run dev` running, open [the simulation](http://127.0.0.1:3000/reflection/simulate).
Select one or more saved weeks and choose **Start simulation**. The latest week is preselected.
Combined runs keep the newest occurrence of each pin. **Change weeks** discards the run.
Direct links accept repeated dates, for example `?week=2026-12-14&week=2026-12-07`.
Empty weeks use three sample pins. Each run starts with unsorted pins and blank answers.
Progress lives in the tab, including completion. Reload to start over. Production returns 404.
