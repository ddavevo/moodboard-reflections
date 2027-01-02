# How a week becomes a reflection

Start with one question. **When I type a takeaway, where does the text go?** Follow the names below in your editor. Use the [component reference](COMPONENTS.md) for props and the [data dictionary](DATA-DICTIONARY.md) for saved fields.

## Find a component

[WeeklyBoard](../app/_components/weekly-board/weekly-board.tsx) sits beside its saved week picker, pin import and data backup controls. [PinPreview](../app/_components/pin-preview.tsx) is shared by the board and reflection steps. Follow the numbered files in the [component reference](COMPONENTS.md) for each step. The [group symbol](../app/reflection/_components/mark.tsx) is shared across steps.

## Change the theme

Edit the `@theme static` block at the top of [app/style.css](../app/style.css). The same value works in JSX and feature CSS. For example, `bg-surface` and `background: var(--color-surface)` read the same token. Static emission keeps tokens available in separately imported stylesheets.

| To change | Look for |
| --- | --- |
| Page and panel colors | `--color-background`, `--color-surface`, `--color-foreground` |
| Buttons and choices | `--color-primary`, `--color-selection`, `--color-choice-border` |
| Canvas and pin selection | `--color-canvas`, `--color-canvas-dot`, `--color-pin-outline` |
| Fonts and titles | `--font-body`, `--font-heading`, `--text-page-title`, `--text-writing-title` |
| Default field and button padding | `--spacing-control-x` and `--spacing-control` |
| Corners and shadows | `--radius-md`, `--radius-card`, `--shadow-dialog`, `--shadow-menu` |

Dialog and menu shadows use `shadow-(--shadow-dialog)` and `shadow-(--shadow-menu)` so you can change them live in DevTools.

Changing `--spacing` scales numeric Tailwind sizes as well as gaps. Use a more specific token to adjust one control. Canvas coordinates, hit targets and responsive breakpoints remain local. Group symbol colors live in [icons.ts](../app/reflection/_lib/sorting/icons.ts) so sorting, priority choices and linked phrases share the same palette.

## Find a style

[PageLayout](../app/_components/page-layout.tsx) places a header and a content container side by side in the DOM, stacked vertically inside `<main>`. WeeklyBoard supplies [Header](../app/_components/weekly-board/header.tsx) for week navigation and profile actions. Next week and Current week use Button to render links for past weeks and disabled buttons otherwise. The weekly heading, notifications, import controls and board or summary render directly inside the content container so its `gap-4` spaces visible sections. Set shared width constraints on the page and individual spacing on each region. Sorting uses `min-h-0` on the content so the canvas fits below the header.

Inspect the element in Chrome and copy its `data-slot` value. Search for the value alone in your editor so the search also finds elements created with TypeScript. For example, `editor-phrase` finds `block.dataset.slot` inside the writing editor. Change the element’s layout in its JSX or the matching feature stylesheet. Chrome’s Styles panel shows which rule wins.

| Inspect this part | Search for | Look for these states |
| --- | --- | --- |
| Week navigation | `week-navigation` | `data-completed` on the board |
| Sorting surface | `sorting-board` | `data-view`, `data-group-open` |
| Pin | `moodboard-pin` | `data-selected`, `data-compact`, `data-group-member` |
| Group choice | `group-priority-choice` | `aria-pressed` |
| Pin choice | `pin-priority-choice` | `aria-pressed` |
| Binder reference | `group-reference` | `data-expanded` |
| Linked phrase | `editor-phrase` or `summary-phrase` | `data-has-group` |
| Group symbol | `group-mark` or `phrase-group-mark` | `data-shape` and the `--tone` color |
| Sorting drag feedback | `selection-marquee` or `pin-drag-preview` | `data-insert` on the destination pin |

| Area | Stylesheet |
| --- | --- |
| Week navigation and responsive header | [weekly-board.module.css](../app/_components/weekly-board/weekly-board.module.css) |
| Binder and side-by-side answers | [reflection-binder.css](../app/reflection/_components/4-reflecting/reflection-binder.css) |
| Writing, reflection cards and drag previews | [weekly-takeaway.css](../app/reflection/_components/5-takeaway/weekly-takeaway.css) |
| Completed reflection and pin closeups | [reflection-summary.css](../app/reflection/_components/6-summary/reflection-summary.css) |

The weekly board uses a CSS Module. The reflection stylesheets retain searchable class names used by the editor and browser tests. Linked phrase highlighting and group symbols are shared across steps and live in the global stylesheet.

To replace an icon, search for the control’s accessible label, such as `Zoom out`, and edit the Lucide element inside it. Button centers a 16px SVG in each icon size. Previous week uses a tooltip on the link itself. The design system shows all sizes and variants.

Edit shared variants in [Button](../app/_components/ui/button.tsx) and theme values in [style.css](../app/style.css). For generic `button` slots, search for the visible text or accessible label to find the caller. Check the browser Styles panel for feature rules that override utilities, especially [workspace.css](../app/reflection/_components/1-sorting/workspace/workspace.css) under `#visual-sorting`.

Edit single-line field styles in [Input](../app/_components/ui/input.tsx) and multiline answers in [Textarea](../app/_components/ui/textarea.tsx). The caller still handles edits and saving. The filmstrip keeps its compact name field styles in the sorting stylesheet.

The [backup dialog](../app/_components/ui/dialog.tsx) and [week navigation and sorting tooltips](../app/_components/ui/tooltip.tsx) render under the document body. Search for `backup-dialog` to edit the panel and `tooltip-content` to style hints. Sorting board prompts still use the native dialog inside the workspace.

Search for `week-checkbox` to edit simulation choices, `pin-filter-options` for sorting filters, `group-actions` for the filmstrip menu and `backup-confirmation` for destructive prompts. The group menu opens in a portal. Each menu item acts on its own group.

Search for `week-browser` to edit the Browse weeks panel and WeekCalendar for saved shortcuts and month navigation. The grid starts on Sunday and highlights the selected Monday through Sunday. Dates beyond the current week are disabled. Choosing a week preserves the explicit Board or Summary view. The sorting filter and group picker use inline popovers so clicks inside them stay within the workspace.

[ToggleGroup](../app/_components/ui/toggle-group.tsx) keeps one view pressed when given a label without a type. Explicit single and multiple types delegate selection to Radix. Dialog content includes a close icon by default. Panels with their own close action set `showCloseButton={false}`. The sorting workspace also styles its compact tabs in `workspace.css`. [Notification](../app/_components/ui/notification.tsx) styles weekly results and sorting messages. Closing “Import complete.” hides the banner until reload without changing the URL or pins. The board clears its temporary message after 2.3 seconds.

## Follow one edit

1. [Reflection](../app/reflection/page.tsx) reads the URL. For `/reflection?week=2026-12-23`, `monday(week)` gives `2026-12-21`. That string, called `weekStart`, identifies the record to load.
2. `useLiveQuery` watches the browser database. Once the record arrives, `currentWeek` holds the week. The page takes `weeklyTakeaway` from it and passes `initialDraft={getTakeawayDraft(weeklyTakeaway)}` to [WeeklyTakeaway](../app/reflection/_components/5-takeaway/5-weekly-takeaway.tsx).
3. `useState(initialDraft)` gives the editor its starting `draft`. Change the writing or a concept name and `draft` can differ from the saved takeaway. React uses `key={weekStart}` to start a fresh editor when the week changes.
4. [TakeawayEditor](../app/reflection/_components/5-takeaway/takeaway-editor.tsx) starts with plain text and inline blocks from [getSegments](../app/reflection/_lib/takeaway.ts). Each input produces a new text and range snapshot through `getWriting`. The editor calls the `onEdit` callback from `TakeawayFields` with the full draft, including concept names. The parent updates `draft` immediately. Each edit restarts a 300 ms timer.
5. After the pause, `saveWeeklyTakeaway(weekStart, value)` checks the screen and writes `weekRecord.weeklyTakeaway` through [updateWeek](../app/_lib/store.ts). A successful write updates the live query. An older save response cannot replace the latest status because the editor checks `versionRef`.

```text
Reflection
  ↓ initialDraft
WeeklyTakeaway → draft and onEdit → TakeawayFields
  ↑                                      │
  └──────────── onEdit(nextDraft) ────────┘
  ↓ after 300 ms
saveWeeklyTakeaway → updateWeek → db.weeks
                                    ↓
Reflection ←────────────────── useLiveQuery
```

**How to read a prop** In `initialDraft={getTakeawayDraft(weeklyTakeaway)}`, the left side is the child's name and the braces contain the parent's expression. In `onEdit={onEdit}`, the value is a function. The child can call it later.

## Follow a pin from import to summary

```text
Are.na → channelBlocks → arenaPins → importWeek → saved week
            server          │           browser       │
                            └── check only → missingPinCount

saved week → getReflectionState → SortPins → PrioritizeGroups → PrioritizePins
                                                                    ↓
ReflectionSummary ← completeReflection ← WeeklyTakeaway ← ReflectOnPin
```

- **Profile picture.** The menu image requests `/profile?avatar`. The server redirects to the configured account’s HTTPS picture or `/avatar.png`. A failed image load also uses the local picture.
- **Open profile.** The [profile route](../app/profile/route.ts) looks up the configured account using the server token and redirects to its Are.na profile. If the account is unavailable, it opens the Are.na homepage.
- **Import.** [Home](../app/page.tsx) gives PinImport two functions. Empty weeks show only Import week. Opening an unfinished week with pins automatically checks for new pins. A positive count shows an Update button above the grid. Only clicking Update starts a reimport. Both ask [arenaPins](../app/_lib/import-pins.ts) for connections in the week. [channelBlocks](../app/_lib/arena.ts) uses the server token. Checking counts missing pins. Importing merges them into this browser's IndexedDB using Dexie.
- **Group filmstrip.** When there are no groups, the row explains how to group selected pins with G. Double-click a group to edit its name directly in the chip. Enter or clicking away saves it. Escape cancels. Drag a chip along the row. A line marks its new position, including in gaps and past the last group. Undo restores the previous order. Priority ranks stay with group IDs.
- **SortPins.** The sorting page header places the ribbon below the week navigation. The ribbon shows the current step between Back and Continue. Back, Exit, the logo and week links wait for pending saves before leaving. The header shows Saved or Saving and offers Retry on failure. Continue is disabled while pins are selected. The top-right toolbar switches between Canvas and Grid, organizes pins and opens the filter. Selecting pins opens the bottom toolbar with Create new group first, followed by Add to group when available and Organize selection for multiple pins. Pressing a canvas pin brings it to the front, where it stays after a click or drag. [SortPins](../app/reflection/_components/1-sorting/workspace/1-sort-pins.tsx) creates a [SortingBoard model](../app/reflection/_lib/sorting/sorting-board.ts) for gestures and group edits. In Grid, Organize selection moves two or more selected pins to the beginning of the visible grid in their current order and scrolls to the top. The pins stay selected and hidden pins keep their slots. Select two or more Canvas pins and choose Organize selection to bring them together in rows centered on their original bounds. Canvas zooms and pans to center the organized pins for both Organize selection and Organize group. They stay selected for dragging. Click a filmstrip group to select its pins in Canvas or Grid. This clears the filter and toggles the tray. To select and arrange a group of two or more pins in either view, open its filmstrip actions menu and choose Organize group. This includes shared and filtered-out pins. In Grid, the group moves to the beginning in its current Grid order and the view scrolls to the top. Other pins keep their relative order. Filmstrip order stays unchanged. Other pins stay in place and may overlap the selection. Choose Organize all pins to arrange the current view in rows with grouped pins first, reviewed pins without a group next and unreviewed pins last. Read each row from left to right, starting at the top. In filmstrip order, each group shows its exclusive pins first, then pins shared with later groups. Each pin appears once. Undo restores the previous arrangement. Use the floating filter at the top right of either view to show pins matching one selected option. Grouped includes pins in at least one group. Shared requires two or more groups. Unreviewed excludes grouped pins and pins marked reviewed. Choose Clear filters to see every pin. Click the heading above the canvas to clear selected pins. If a filmstrip is open, click again to close it. Drag from empty space to select pins and hold Shift to extend the selection. On the grid, drag a pin or selection to the insertion line to reorder visible pins. Undo and redo include these moves. Canvas coordinates and group membership stay unchanged. `onSaveProgress` saves progress. `onContinue` also advances to Create new group. The [homepage WeeklyBoard](../app/_components/weekly-board/weekly-board.tsx) is a separate React component.
- **Choose.** Clicking a group calls `onToggleGroupPriority(i + 1)` in [PrioritizeGroups](../app/reflection/_components/2-3-prioritizing/2-prioritize-groups.tsx). Reflection puts the number into a form field named `pick`. [togglePriority](../app/reflection/_lib/actions.ts) updates group ranks. Both selection screens show a checkmark and keep priority order internally. Names are optional. Step 2 omits blank names. The binder prompts “Name this group” until you type a name. On the next step, PrioritizePins sends a pin ID through `onTogglePinPriority` and the same action updates that group's `prioritizedPinIds`.
- **ReflectOnPin.** The binder displays each group’s sorting icon beside its name. If two groups pick the same pin, `getGroupPrioritiesAndReflections` creates one note with both names. ReflectOnPin saves both answers on that pin after 300 ms of inactivity or before navigation. Partial drafts can be saved and resumed. Next requires both answers. Earlier drafts keep their original prompts and completion rules. `moveReflection` follows priority order, reopens shared answers for editing each time a pin appears and visits a collective draft after each group with at least two prioritized pins. Live and practice reflections skip ungrouped pins. Completed weeks still show existing ungrouped notes.
- **Binder.** A direct jump saves even a partial answer. Shared rows open the same draft in their own group context. Group answers live on the week by UID, so sorting and renaming preserve them. Only eligible groups contribute to completion. The last Next returns to any unfinished answer before opening the takeaway. Review opens saved answers read-only. Practice keeps its own copies.
- **Your reflections.** Step 5 shows Step 4 answers beside the writing field. On narrow screens, writing comes first and the reflections appear below it. Shared pins appear once with their group names. Search matches concept names, group names, pin titles and answers. Expand a card to name a concept. Clear the field to remove its name. The writing and concepts save together without changing Step 4. Completion still requires writing. Practice keeps names in the tab’s simulation result.
- **Insert a reflection.** Your reflections lists groups first, followed by individual pins. Drag a card into the writing or choose + to insert at the last caret position. If the caret is inside a word, + inserts at the nearer end of the word. A tie puts the phrase after the word. A compact preview above the pointer shows the linked phrase and leaves the drop caret visible. When the writing ends with a linked phrase, the typing caret appears just beyond its edge. Choose **+ Name concept** on an unnamed card to open it and start typing a name. Each new phrase starts with the concept name or the first five words of the first answer. Longer unnamed answers get an ellipsis. Inserted phrases follow the concept name as you type. Clearing the name restores the abbreviated answer. Editing one phrase makes its wording independent. Escape cancels the edit and restores its previous behavior. Linking words you wrote always preserves them.
- **Inspect and edit.** Pin-only phrases have a tinted background without icons. Phrases linked to groups have a white background, a thin outline and icons for the directly linked groups, even when they also link to pins. Reflection cards and search results retain the group icons from Step 4. Click a phrase or focus it and press Enter to open its supporting reflections beside the writing. The sidebar stays visible. Press Escape or click outside to close the popup. Drag a linked phrase to reposition it in the writing. Dropping inside a word moves the phrase to the nearest end of that word. A green caret previews the position. Double-click or press F2 to edit in place. Linked phrases hide spelling and grammar underlines, including during edits. Regular writing keeps the browser’s proofing settings. Enter commits the wording, Escape restores it, and clearing the wording removes the phrase. Unlink keeps the writing. Review allows inspection only.
- **Link existing writing.** Select unlinked words in one paragraph. Choose Link text or press Ctrl+K (⌘K on Mac). Search and select one or more reflections, then choose Link selection. Escape cancels and restores the selection. To revise the sources, click the phrase and choose Edit link. Clearing the last source offers Unlink.
- **Mention.** Choose @ Mention or type @ at the start of the writing or after whitespace. Search, then click a result or press Enter for the first match. Inserting replaces a typed @ with the linked wording. Cancel keeps the literal @.
- **Finish.** `completeReflection` checks the notes and takeaway, records `completedAt` and the page opens the summary. Home passes the full takeaway through WeeklyBoard. [getSummaryReflections](../app/reflection/_lib/reflection-summary.ts) reads the binder in group order and keeps shared pins in each section. It can also resolve the reflection references from a linked phrase without changing the week.
- **Revisit a week.** A completed week opens Summary by default, including from an old Review reflection link. Board shows the imported collection. Choosing Board or Summary keeps that choice when moving between weeks. An incomplete week always shows Board. Summary opens All pins with one preview per reflected pin ID. By group repeats a shared pin under each group and keeps ungrouped answers accessible. Select a group or pin to read its answers. On desktop, focus My takeaway to scroll long writing with the keyboard. Hover over a linked phrase or tab to it to highlight matching pins in either view. Select it with a click, Enter or Space to read the linked reflections. Selecting it again or choosing Close returns to the same collection view. A phrase with no available references remains plain writing.
- **Read the answers.** Switching views keeps the selection open. All pins shows the selected group reflections first, then one row per pin with its membership icons. By group places each group reflection above its own rows. A shared pin can appear in several sections while counting once. Concept names come from the saved reflection references. The wording in the takeaway stays unchanged.
- **Enlarge a pin.** Select an image in a row to see the full image and its source link when available. Back to notes or Escape returns to that row, even when the pin appears in two groups. Close or Escape returns to the collection. When Data & backup is open, Escape dismisses that dialog first. When the original control is unavailable after a view change, focus moves to the current view button. Regular edits through `updateWeek` skip completed weeks.

## Where to look when something surprises you

| Question | Follow this path |
| --- | --- |
| Why did I return to an earlier step? | Compare `savedScreen` with `currentScreen` in [getReflectionState](../app/_lib/store.ts). Missing choices can override the bookmark. |
| Why does a post saved in several channels appear once? | The weekly board counts and shows matching previews once across both sections. Saved blocks, group memberships and reflections stay intact. |
| Why did an imported pin disappear? | `importWeek` marks absent blocks inactive. `getActivePins` filters them out. |
| What happens on Exit? | Reflection flushes delayed board edits and awaits the pending write. ReflectOnPin and WeeklyTakeaway handle their own form exits. |
| Does reviewing change my week? | ReflectionSummary has no save callbacks. [ReflectionPractice](../app/reflection/_components/practice/reflection-practice.tsx) runs only in development and passes temporary results through this tab's `sessionStorage`. |
| Where is my backup? | Choose **Manage data** from the profile menu. [DataBackup](../app/_components/weekly-board/data-backup.tsx) downloads JSON. Import validates the file, shows the incoming week count and waits for Replace all weeks. Clear local data requires Delete all data. Both prompts focus Cancel first. Clearing site data can erase local work. |

For another practice trace, search for `onRenameGroup=` in ReflectOnPin. Editing a binder heading queues the name by group UID for the next autosave or navigation. Then compare it with the local callback in ReflectionPractice.

## Archive a reflection export

Run `node scripts/archive-reflections.mjs path/to/export.json` with a JSON export from Data & backup. The script validates the export, copies the original bytes to a new folder under `data/archives/` and writes a linked Markdown index and one file per week. Each pin has a question and answer table. Empty answers appear as dashes. This folder is ignored by Git. Keep a separate copy for safekeeping. The script reads the supplied snapshot only and leaves browser storage untouched.

## Previewing shared styles

Run `npm run dev` and open [/design-system](http://127.0.0.1:3000/design-system). Try controls under UI Components or search Theme tokens by name or value. Live theme temporarily overrides CSS variables on the document so menus and dialogs share the preview. Reset theme, reload or leave the page to clear overrides. Make lasting theme edits in the static theme block in `app/style.css`. The route calls `notFound()` outside development.

Open Application Components to see all specimens together. Each card lists its source, searchable `data-slot` labels and style locations. The inert previews show examples such as selected pins, filled answers and individual linked phrases for pins and groups. Live theme changes still apply.
