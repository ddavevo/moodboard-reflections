# Data dictionary

[Walkthrough](HOW-IT-WORKS.md) · [Component props, state and refs](COMPONENTS.md)

## Same name, different meaning

| Name | How to tell which one you have |
| --- | --- |
| `week` | In the URL it's a date string. In `sorting(week)` it's the full record. `w` usually abbreviates that record. |
| `current` | Home and Reflection mean the selected week. Walkthrough and `move` mean a screen key. In `timer.current`, it means the value held by a React ref. |
| `state` | `sorting(current)` calculates a view of the week. `board.state` holds interactive canvas data. `useState` remembers a component's own value. |
| `board` | In Walkthrough it's a return URL. In sorting controls it's the object that handles interactions. |
| `selected` | In `sorting` these are ranked choices. In the canvas they're highlighted pin indexes. In WeekPicker they're Monday strings. |
| `ready` | In `sorting` the choices meet the rules. In SavedWeeks and TakeawayExit the browser handlers are attached. |

## Saved week

[history.ts](../app/_lib/history.ts) uses Zod to check data and infer TypeScript types. `?` means a field can be absent. `null` means the field explicitly has no value. `[]` after a type means a list.

| Week field | Type | Meaning |
| --- | --- | --- |
| `start` | string | Monday in YYYY-MM-DD form. [week.ts](../app/_lib/week.ts) uses Los Angeles calendar days. |
| `saved` | string or null | Resume bookmark, initially null. Examples include `sort`, `categories`, `pins:abc`, `annotate:17` and `takeaway`. |
| `completedAt` | ISO timestamp or null | Set by `finish` when the week is complete. |
| `takeaway` | string | Weekly text, initially empty. |
| `pins` | stored pin[] | Includes inactive pins so a returning block can keep its draft. |
| `visual?` | Group[] | Groups in board order. A pin may appear in several. |
| `layout?` | Layout | View settings and pin positions. |
| `categories` | category[] | Older grouping format. Each has numeric `id`, `name`, `is_misc` (1 for Miscellaneous) and `rank`. `groupsFor` converts these when `visual` is absent. |

## Which ID should I use?

Imagine the first pin on screen has local ID 17 and Are.na block ID 812. Its board index `i` is 0. Dragging works with 0, the saved group includes 17, and a later import matches 812. An index can change when the list changes.

| Field | Meaning |
| --- | --- |
| `arena_block_id` | Are.na block number used to match imports. Simulation also uses it as the pin ID for combined weeks. |
| `id` on a stored pin | Local number within one week. Also used in `annotate:17` and as a key in `drafts`. |
| `uid` on a group | Stable string used for renaming and `pins:<uid>` bookmarks. |
| `id` on a derived group | One-based position in `visual`. `visual[id - 1]` finds the saved group. |
| `ids` and `picks` | Ordered arrays of local pin IDs. The first contains members, the second contains prioritized members in choice order. |
| `rank` | 1, 2, 3 or null. Lower numbers come first. A pin's derived rank depends on its position in this group's `picks`. |

## Pin and group details

- **Imported Pin** has `arena_block_id`, `type`, nullable `title`, `source_url` and `image_url`, and `created_at` for the connection time. `pinsFor` returns these fields plus `id` for active pins.
- **Stored pin** also has `active` (present in the latest import), `category_id` and `rank` for older selections, and optional `draft`. A derived group gets copies with that group's category and rank.
- **Group** adds `name` and `icon` (0–63) to `uid`, `ids`, `picks` and `rank`. [icons.ts](../app/reflection/_lib/sorting/icons.ts) maps the number to a color and shape.
- **Annotation** holds `creative_language` (the decision), `why_effective` (its effect), `how_to_expand` (what to try), `integrate` (null unanswered, 0 no, 1 yes) and `integrate_specifics` (how). [complete](../app/_lib/annotation.ts) requires all three written answers and a decision, plus specifics for yes.

## Calculated by [sorting](../app/_lib/store.ts)

| Name | Meaning |
| --- | --- |
| `pins`, `categories` | Active stored pins and the week's category list. |
| `groups`, `top` | Groups with their pin objects attached, then only ranked groups in priority order. |
| `notes` | One per chosen pin. `pin` is the item, `category` joins group names, `key` identifies the screen, `draft` holds answers or a blank form. |
| `saved`, `screen` | Stored bookmark and the screen the current choices allow. |
| `groupIndex`, `group` | Zero-based position in `top` and the corresponding group. Outside pin selection these are −1 and undefined. |
| `selected`, `maximum`, `ready` | Ranked choices, limit and permission to advance. With one option choose one, with two choose one or two, with three or more choose three. Selected groups also need names. See [selection.ts](../app/_lib/selection.ts). |

## Sorting workspace

[BoardState](../app/reflection/_lib/sorting/types.ts) uses indexes while the board is open. Saved [Layout](../app/_lib/history.ts) uses IDs.

- `mode` selects canvas (0) or contact sheet (1). `filter` shows all (0), unreviewed (1) or shared (2).
- `x`, `y` and `z` describe canvas offset and zoom. `gridZoom` and `scroll` preserve the contact sheet view.
- `active` identifies the open group, saved as a uid or null. `reviewed` tracks manually reviewed pins. Group membership also counts toward review.
- `positions` stores each pin's `id`, `x`, `y` and optional `edit` pair of strings. `members` in a live BoardGroup becomes `ids` on save.
- `source` holds display items with `id`, `title`, `url` and `image`. `dialog` identifies the current prompt, `toast` a temporary message. [BoardHistory](../app/reflection/_lib/sorting/history.ts) keeps `past` and `future` snapshots for undo and redo.

## Names along a save

```text
weekly text    current.takeaway → initial → text → saveTakeaway → w.takeaway
pin answers    pin.draft → item.draft → draft → saveDraft → stored pin.draft
group members  board group.members → group.ids → w.visual → state.groups[].pins
```

The arrows show where values are copied or transformed. Editing `text` changes the editor immediately. The database changes only when a write succeeds.
