# Friday reflection

## Step 0 — inspect a channel

Use Node.js 22 or newer. No packages are required.

1. Copy `.env.example` to `.env.local` if the local file is missing.
2. Set `ARENA_CHANNEL_SLUG` to the channel slug and `ARENA_TOKEN` to a [personal access token](https://www.are.na/developers) with read access. Keep this file private.
3. Run `node --env-file=.env.local inspect.mjs` from this directory.

The script prints all blocks newest first, skipping nested channels. Missing previews appear as null. Output can include private URLs. Nothing is imported or saved. Weekly import starts in Step 1.

## Step 1 — Board

The Board keeps the original week status and tracks reflection progress separately.

Use Node 25.8 or later with built-in SQLite. Run `npm ci`, then `npm run dev` and open http://127.0.0.1:3000. Use the same two environment variables as above.

The grid opens on the current Monday–Sunday week in America/Los_Angeles. Use the arrows or choose any date and click **Show week**. Click **Import week** to fetch blocks created that week. Repeat imports update matching IDs and keep previously saved pins. Opening a week reads local data.

Keep the ignored `data/` directory for the SQLite database and downloaded previews. If a preview cannot be cached the app tries the remote image, then a text card. This local preview has no passcode. Keep it on localhost. Vercel deployment requires durable database and image storage.

## Step 2 — Reflection preview

Select a week with pins, then **Start reflection**. Back and Next save your position in SQLite. Exit returns to that week. **Resume reflection** continues from the saved screen.

## Step 3 — Sort

Select a category or type a name and click **Create & assign**. Each pin has one category. Choosing again replaces the assignment. Miscellaneous is always available. Choices save immediately. Next moves to the next pin and Back lets you revise a choice. Exit and resume return to the same pin. All pins must be assigned before the category selection opens.

## Step 4 — Narrow your choices

For both nonempty categories and pins within each chosen category, choose exactly three when at least three are available. With two, choose one or both. With one, select it to continue. Miscellaneous is excluded. If every pin is in Miscellaneous, use Back to assign at least one pin elsewhere.

Click again to deselect. Selection order sets rank. Each change saves immediately. Removing a category clears its picks. Moving a pin removes its priority. A category only loses its selection when emptied or deselected.

## Step 5 — Annotate

Review each prioritized pin in rank order. Answer all three written prompts and select Yes or No. Yes requires specifics. Choosing No clears the specifics. Drafts save to SQLite after a short pause. Back and Exit save immediately, even for incomplete answers. Next requires a complete answer and opens the takeaway screen after the final pin.

## Step 6 — Takeaway and recap

Write your takeaway and choose **Reveal recap**. The draft autosaves. Back and Exit save immediately. The recap shows your takeaway, integration decisions and annotated pins by category. Use Back to revise, or Exit to resume later. **Complete week** records the completion time and makes the recap read-only, then returns to the Board with a save confirmation. Use **Summary** on the Board to reopen it.

## Step 7 — Review past weeks

Use **Saved weeks** to jump to an imported week, or use the arrows or date picker. Completed weeks have two views. **All pins** marks prioritized pins and includes Miscellaneous. **Summary** shows the takeaway, integration decisions, and annotated pins grouped by category. Switching between completed weeks keeps the selected view. Unfinished weeks open on the grid with Start or Resume.
