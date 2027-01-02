# Data dictionary

[How it works](HOW-IT-WORKS.md) · [Component props, state and refs](COMPONENTS.md)

## Temporary backup state

The Are.na account’s `avatar` is optional and never stored in weeks or backups. DataBackup uses `dialogOpen` for the backup dialog and the `profile` button ref for focus restoration. DataBackup keeps `pendingAction` in memory. It holds a validated backup for replacement, the string `clear` for deletion, or `null` when there is no confirmation pending. Cancel and Escape discard the request. This state never enters a saved week or export.

## Display-only attributes

- PageLayout uses `data-slot="page-header"` and `data-slot="page-content"` by default. WeeklyBoard passes the view and simulation query string to Header as `query` for week links. Header includes it in the `href` passed to Button for Next week and Current week. Sorting uses the same saved week labels and an empty `query` to open the chosen weekly board. The board uses `weekly-header` and `weekly-content`, and reflection steps keep `reflection-header`.
- `--pin-layer` records a canvas pin’s most recent press order. Stacking is temporary and is never saved.
- The sorting surface exposes `data-view` as `canvas` or `grid`. `data-group-open` is true when a group is active. Each pin exposes selection, compact zoom and active group membership through `data-selected`, `data-compact` and `data-group-member`.
- During gestures, `data-pan-ready`, `data-panning` and `data-drag-over` are present only while active. `data-insert` indicates `before` or `after` during grid reordering.
- `data-shape` is the readable shape name derived from the numeric group icon. `data-expanded` identifies an enlarged binder reference. These DOM attributes do not change the saved format.

[Mark](../app/reflection/_components/mark.tsx) renders the existing numeric group `icon` across reflection steps. Its color and shape are derived from that value. The priority picker and linked phrases read the same palette in [icons.ts](../app/reflection/_lib/sorting/icons.ts). Theme tokens are display settings and do not enter backups.

Button exposes its size as `data-size` (`xs`, `sm`, `default`, `lg`, `icon-xs`, `icon-sm`, `icon` or `icon-lg`). This is a styling choice and is never saved.

ToggleGroup with `type="single"` takes a string and `type="multiple"` takes a string array. Neither adds stored fields. The labeled view switch uses `canvas` and `grid` for the sorting toolbar’s view switch and `pins` and `groups` for the summary view. The sorting page places `sorting-controls` inside `page-header`. The sorting ribbon shows Sort as the current step without storing a separate step number. SortPins converts the selection to the existing numeric `mode`. ReflectionSummary keeps `byGroup` locally. Notification variants (`success`, `error`, `toast`) affect presentation and announcements only. When `dismissible` is set, `isDismissed` tracks visibility locally.

Field slots identify where a value is edited. For example, `binder-group-name`, `group-chip-name` and `filmstrip-group-name` all edit a group name. `pin-answer` and `group-answer` repeat for each question. The surrounding label identifies the question.

Tooltip accepts an optional `label` for the hint shown on hover or focus. It is never saved.

`data-icon="only"` identifies a decorative icon inside a control with its own accessible name.

`data-slot` labels a rendered part, such as `backup-open` or `moodboard-pin`. Repeated pins share a label. Button exposes its `variant` as `data-variant` (`default`, `outline`, `secondary`, `ghost`, `link`, `choice` or `destructive`). These attributes stay in the browser DOM and never enter saved weeks or backups.

## Which name do I need?

| Name | Meaning |
| --- | --- |
| `monthStart` | First day of the month displayed in WeekCalendar. Local to the open popover. |
| `weekStart` | Monday date used to load a week. The database key is still `start`. |
| `currentWeek` | The record loaded by Home or Reflection. |
| `currentScreen` | Which step to display. Actions check `expectedScreen` to avoid saving a stale form. |
| `reflectionState` | Calculated progress from `getReflectionState(currentWeek)`. |
| `boardUrl` | Return link. Inside sorting controls, `board` is the SortingBoard instance. |
| `selected` | Temporary pin indexes that determine which board actions appear in Canvas and Grid (cleared on outside click with or without a filmstrip) or checked practice dates. `prioritizedItems` contains ranked choices. |
| `canContinue` | Whether the reflection choices meet the rules. `ready` in SavedWeeks and TakeawayExit means handlers are attached. |

## Why two lists of prioritized pins?

Imagine Color prioritizes pins 8 and 3, and Motion prioritizes 3 and 5.

- `group.prioritizedPinIds` stores each group's choices in order, here `[8, 3]` and `[3, 5]`. Pin 3 has different ranks in the two groups.
- `prioritizedPinIdSet` in WeeklyBoard contains 8, 3 and 5 once each. It answers whether a pin belongs in the prioritized section. The board keeps one preview per source URL, ignoring common tracking parameters and matching X and Twitter posts by status ID. Image pins use their image URL when available. Pins without a source use the image URL or fall back to the block ID.
- `prioritizedPins` contains the actual pin objects shown in that section. Pin 3 has one reflection with both group names.

Version 2 automatically converts version 1 IndexedDB records and imports version 1 JSON backups. The older names `visual`, `ids`, `picks`, `rank`, `saved` and `takeaway` become `pinGroups`, `pinIds`, `prioritizedPinIds`, `priorityRank`, `savedScreen` and `weeklyTakeaway` respectively.

## Saved week

[history.ts](../app/_lib/history.ts) uses Zod to check data and infer TypeScript types. `?` means a field can be absent. `null` means the field explicitly has no value. `[]` after a type means a list.

| Week field | Type | Meaning |
| --- | --- | --- |
| `start` | string | Monday in YYYY-MM-DD form. [week.ts](../app/_lib/week.ts) uses Los Angeles calendar days. |
| `groupReflections` | optional record keyed by group UID | Each draft stores `observation` and `differences` as strings. Both need non-whitespace text for completion. Step 5 displays groups first without changing saved priorities. |
| `savedScreen` | string or null | Resume bookmark, initially null. Examples include `sort`, `categories`, `pins:abc`, `annotate:17`, `annotate:17:abc` (shared pin in a later group), `group-reflection:abc` and `takeaway`. |
| `completedAt` | ISO timestamp or null | Set by `completeReflection` when the week is complete. |
| `weeklyTakeaway` | TakeawayDraft or earlier string | New weeks start with empty `text` and an empty `concepts` array. `getTakeawayDraft` reads earlier strings as writing without names. |
| `linkedPhrases` | optional array | Each phrase has a unique `id`, inclusive `start`, exclusive `end` and one or more distinct `reflections`. Offsets count UTF-16 code units in `text`. Ranges must be ordered, nonempty, within the writing and free of overlaps or split surrogate pairs. Each insertion gets a new ID. For + insertions, offsets reflect the final placement at a word boundary. The drag preview, typing caret and drop caret are temporary and add no characters to the writing. Moving a phrase recalculates offsets and keeps its ID, references and wording mode. The optional `wordingMode` is `automatic` for insertions and `custom` for edited or selected words. Older phrases without a mode keep their text. Automatic wording follows the first reflection until that source is removed, which makes the phrase custom. Unlinking removes only the range and references. Updating the supporting reflections keeps the same phrase ID and spelling. Removing the final reflection unlinks the phrase. A group reference selects the white background and group icons. Pin-only references select the tinted background. Group icons and tints come from the binder at display time and are never stored in the phrase. |
| `concepts` | array | Each entry has a nonblank `name` and a `reflection` reference. One name per reflection per week. Opening the name field creates no entry. |
| `reflection` | ReflectionReference | A pin uses `kind: "pin"` and `pinId`. A group uses `kind: "group"` and `groupUid`. Shared pin visits use the same ID. |
| `pins` | stored pin[] | Includes inactive pins so a returning block can keep its draft. |
| `pinGroups?` | Group[] | Groups in board order. A pin may appear in several. |
| `layout?` | Layout | View settings and pin positions. |
| `categories` | category[] | Older grouping format. Each has numeric `id`, `name`, `is_misc` (1 for Miscellaneous) and `priorityRank`. `getWeekGroups` converts these when `pinGroups` is absent. |

## Which ID should I use?

Imagine the first pin on screen has local ID 17 and Are.na block ID 812. Its board index `i` is 0. Dragging works with 0, the saved group includes 17, and a later import matches 812. An index can change when the list changes.

| Field | Meaning |
| --- | --- |
| `arena_block_id` | Are.na block number used to match imports. Simulation also uses it as the pin ID for combined weeks. |
| `id` on a stored pin | Local number within one week. Also used in `annotate:17` and as a key in `drafts`. |
| `uid` on a group | Stable string used for renaming and `pins:<uid>` bookmarks. |
| `id` on a derived group | One-based position in `pinGroups`. `pinGroups[id - 1]` finds the saved group. |
| `pinIds` and `prioritizedPinIds` | Ordered arrays of local pin IDs. The first contains members, the second contains prioritized members in choice order. |
| `priorityRank` | 1, 2, 3 or null. Lower numbers come first. Selection buttons show a checkmark for any non-null rank. A pin's derived rank depends on its position in this group's `prioritizedPinIds`. |

## Pin and group details

- **Imported Pin** has `arena_block_id`, `type`, nullable `title`, `source_url` and `image_url`, and `created_at` for the connection time. `getActivePins` returns these fields plus `id` for active pins.
- **Stored pin** also has `active` (present in the latest import), `category_id` and `priorityRank` for older selections, and optional `draft`. A derived group gets copies with that group's category and rank.
- **Group** adds `name` (empty allowed) and `icon` (0–63) to `uid`, `pinIds`, `prioritizedPinIds` and `priorityRank`. [icons.ts](../app/reflection/_lib/sorting/icons.ts) maps the number to a color and shape. Binder sections keep the original `groupName` for editing and use the board position for a fallback display name elsewhere. Step 2 and binder inputs omit that fallback.
- **Annotation** stores two strings, `observation` and `contributingFactors`. Both need non-whitespace text to advance. The same schema validates drafts on backup export and restore.
- **Legacy annotation** holds `creative_language` (the decision), `why_effective` (its effect), `how_to_expand` (what to try), `integrate` (null unanswered, 0 no, 1 yes) and `integrate_specifics` (how). [isReflectionComplete](../app/_lib/annotation.ts) requires all three written answers and a decision, plus specifics for yes.

## Calculated by [getReflectionState](../app/_lib/store.ts)

| Name | Meaning |
| --- | --- |
| `pins`, `categories` | Active stored pins and the week's category list. |
| `groups`, `prioritizedGroups` | The empty filmstrip hint is never stored. Groups in saved filmstrip order with their pin objects attached, then only ranked groups in priority order. |
| `binder`, `destinations` | Ordered sections and their rows. Each section carries the group icon number or null for Ungrouped. Each visit to a shared pin counts toward progress and has its own bookmark. All visits share one draft. Completion is derived from the draft. |
| `reflections` | Step 5 cards derived from binder destinations in order, excluding repeated pin visits. Each card has a key, group flag, group context, pins and question/answer pairs. The search query and card expansion are temporary. |
| `pinReflections` | One per prioritized pin, plus saved ungrouped notes in completed weeks. `pin` is the item, `category` joins group names, `key` identifies the screen, `draft` holds answers or a blank form. |
| PinImport `empty` | Derived from zero active pins. Skips the automatic check and shows Import week. |
| PinImport `count` | Temporary missing pin count. Zero hides the banner and null indicates a failed check. Neither field is saved. |
| WeeklyBoard `selectedView` | The URL choice `board` or `summary`, otherwise undefined. Without a choice, completed weeks open Summary. Incomplete weeks show Board. This value stays out of saved weeks. |
| Summary `byGroup`, `selection` | Local boolean for grouped display and either a ReflectionReference, a linked phrase from a Segment or null for open answers. Hovered and focused phrases use the same Segment data. These values reset on week change and stay out of backups. |
| Summary `enlargedPin` | Pin shown in the closeup or null. The pin, scroll positions and focus targets are temporary navigation state. |
| Summary `selectedGroupUid` | Derived from a directly opened group. A pin’s memberships alone never select group answers. |
| Summary `sections` | Derived binder sections in priority order. A directly linked pin keeps each group context. Only explicitly selected groups contribute collective answers to a selection. The separate `pinReflections` result contains one entry per pin ID. |
| `savedScreen`, `currentScreen` | Stored bookmark and the screen the current choices allow. |
| `currentGroupIndex`, `currentGroup` | Zero-based position in `prioritizedGroups` and the corresponding group. Outside pin selection these are −1 and undefined. |
| `prioritizedItems`, `prioritizationLimit`, `canContinue` | Ranked choices, limit and permission to advance. With one option choose one, with two choose one or two, with three or more choose three. Selected groups also need names. See [selection.ts](../app/_lib/selection.ts). |

## Sorting workspace

[BoardState](../app/reflection/_lib/sorting/types.ts) uses indexes while the board is open. Saved [Layout](../app/_lib/history.ts) uses IDs.

- `mode` selects canvas (0) or grid (1). `filter` stores one choice of Unreviewed (1), Shared (2) or Grouped (4). Zero shows all pins. Older combinations open with the filter cleared.
- `x`, `y` and `z` describe canvas offset and zoom. `gridZoom` and `scroll` preserve the grid view. Optional `gridPinIds` stores grid order by stable ID. The board resolves these to `gridPinIndexes`, skipping missing pins and appending new pins in source order. Older layouts start in source order. Clicking a filmstrip group or choosing Organize group sets the temporary selection to a copy of its members and clears the saved filter. On Canvas, Organize selection and Organize group update the targeted positions and save the centered view (`x`, `y`, `z`) in the same undo step. In Grid, Organize selection keeps hidden slots fixed. Organize selection and Organize group move selected pins to the first visible slots in `gridPinIndexes` and reset `scroll` to zero without changing Canvas positions. Organize all pins updates this order in Grid or resets positions and zoom in Canvas. Shared pins appear after the exclusive pins of their first group. Group memberships and review data stay unchanged.
- `active` identifies the open group, saved as a uid or null. `reviewed` tracks manually reviewed pins. Group membership also counts toward review.
- `positions` stores each pin's `id`, `x`, `y` and optional `edit` pair of strings. `members` in a live BoardGroup becomes `pinIds` on save.
- `source` holds display items with `id`, `title`, `url` and `image`. `dialog` identifies the current prompt, `toast` a temporary message. [BoardHistory](../app/reflection/_lib/sorting/history.ts) keeps `past` and `future` snapshots for undo and redo.

## Names along a save

```text
weekly draft   currentWeek.weeklyTakeaway → initialDraft → draft → saveWeeklyTakeaway → weekRecord.weeklyTakeaway
pin answers    pin.draft → item.draft → draft → savePinReflection → stored pin.draft
group members  board group.members → group.pinIds → weekRecord.pinGroups → reflectionState.groups[].pins
```

The arrows show where values are copied or transformed. Editing `text` changes the editor immediately. The database changes only when a write succeeds.

## Development theme preview

`tokens` contains CSS property names and declared values from `app/style.css`. `edits` maps changed names to temporary CSS values. Both exist only for the design system page and never enter saved weeks or backups.

The application gallery uses fixed sample dates, pins, groups and a SortingBoard from `app/design-system/_components/application/samples.ts`. The board has a fixed selection and active group. The phrase samples use a binder built from the Light group and its two pins. The gallery never loads or saves a week.
