# Component reference

[How it works](HOW-IT-WORKS.md) · [Data dictionary](DATA-DICTIONARY.md)

Search for the name after `<` in the JSX. Each row lists incoming props, then what the component remembers or sends out. `?` means optional. `ReactNode` means displayable content. A callback is a function the parent gives the child to call.

`useState` returns a value and a setter, such as `text` and `setText`. Changing state asks React to render again. A ref holds a value in `.current` without triggering a render. A live query follows changes in stored data.

## Pages and shared controls

Next.js provides `searchParams` as a promise. The pages use `use(searchParams)` to read the URL fields below. Each field is an optional string unless noted.

| Component | Props and source | What happens here |
| --- | --- | --- |
| [Layout](../app/layout.tsx) | `children` (ReactNode) from Next.js | Wraps the active page. |
| [ErrorPage](../app/error.tsx) | `reset` (function) from Next.js | Try again calls `reset()`. |
| [Home](../app/page.tsx) | `searchParams` with `week`, `result`, `view`, `simulation` | Live `data` contains weeks newest first. Picks `current`, binds `start` to check, save and begin, and passes shared `props` to Board or SimulationBoard. |
| [Reflection](../app/reflection/page.tsx) | `searchParams` with `week`, `review`, `simulation` | Live `current` feeds `sorting`. `status` displays save feedback. Refs hold `flush` (start delayed save), `pending` (latest write promise) and `retry` (repeat operation). Renders the active step or Walkthrough. |

### [Board](../app/_components/board.tsx)

Home or SimulationBoard supplies these props. `BoardProps` covers the first five. `{...props}` passes each field by name.

| Prop | Type | Purpose |
| --- | --- | --- |
| `start` | string | Monday used in navigation links |
| `dates` | string | Display label for the week or simulation |
| `weeks` | array of objects with string fields `start` and `label` | Saved week options |
| `result?` | string | Feedback from a previous action |
| `view?` | string | Requests the summary when available |
| `pins` | array from `pinsFor` | Active pin previews |
| `state` | summary data or null | Supplies `top` and `notes` for completed work |
| `takeaway` | string | Weekly writing for Summary |
| `simulation?` | boolean | Keeps navigation in practice mode |
| `pinImport?` | ReactNode | Import controls supplied by Home |
| `children?` | ReactNode | Start or resume form supplied by Home |

Board derives `completed` from the presence of `state`. It splits `pins` into `priorityPins` and `otherPins` using note IDs. Its **PinGrid** takes `pins` (a subset of that array) and renders previews.

| Component | Props and source | State, refs and actions |
| --- | --- | --- |
| [Preview](../app/_components/preview.tsx) | `src` (URL or null), `title` (string) from the calling view | `failed` switches to fallback content on image error. |
| [SavedWeeks](../app/_components/saved-weeks.tsx) | `weeks` (Board options), `summary` (boolean) | `ready` enables selection after mount. Navigates to the selected date and preserves summary mode. |
| [PinImport](../app/_components/pin-import.tsx) | Home's `check` returns a promise of a message, `save` returns a promise of completion | `useActionState` supplies `message`, `run` and `pending` for checks. **ImportButton** takes no props and reads its own form's `pending` via `useFormStatus`. |
| [DataBackup](../app/_components/data-backup.tsx) | None | `message` reports results and `busy` guards operations. Refs `dialog` and `file` point to controls. Live `last` tracks export metadata and `usage` counts weeks and estimates KB. Downloads, restores or clears data. |

## Reflection steps

Reflection supplies the live versions. Walkthrough reuses controls with local values and callbacks. See [the dictionary](DATA-DICTIONARY.md) for the fields inside `Group`, `Layout` and `Annotation`.

### 1. [Sort](../app/reflection/_components/1-sort.tsx)

| Prop | Meaning |
| --- | --- |
| `pins`, `groups`, `layout?` | Active stored pins, Group array and optional saved Layout |
| `hidden` | Boolean controlling workspace visibility |
| `persist?` | Callback receiving groups and layout for an intermediate save |
| `commit` | Callback receiving groups and layout when continuing |
| `flush?` | Parent ref where Sort installs the board's save function for Exit |

`initial` keeps the mounting inputs stable across live updates. `board` holds the interactive model. `root` and `canvas` reference DOM elements for [gestures](../app/reflection/_lib/sorting/gestures.ts). `refresh` increments a reducer counter to redraw after model changes. `save` reconciles membership with existing ranks and picks before calling the parent.

### 2. [Narrow](../app/reflection/_components/2-narrow.tsx)

`groups` (Group array) supplies membership and `pins` (active pins) supplies previews. `select?` receives a one-based group number. `rename` receives a uid and new name. `full` means three groups are ranked. The parent owns the choices.

### 3. [Prioritize](../app/reflection/_components/3-prioritize.tsx)

`state` supplies `groups`, `group`, `groupIndex`, `selected`, `maximum` and `top`. `submit?` reports a choice as FormData. `readOnly?` is a boolean defaulting to false. `full` compares the selection count with the limit.

### 4. [Reflect and ReflectFields](../app/reflection/_components/4-reflect.tsx)

- **Reflect** receives `start` (Monday string), `item` (one note), `number` and `total` (progress numbers), and `src` (preview URL or null). `draft` holds editable answers, `status` reports saves and `leaving` guards navigation. Refs `timer` and `revision` delay writes and identify the latest edit. `persist` calls `saveDraft`. Navigation saves before exiting or calling `move`.
- **ReflectFields** receives `item`, `number`, `total` and `src` as above, plus `draft` (Annotation), `leaving` (boolean) and `edit` (callback receiving just the changed fields). Reflect or Walkthrough merges those changes.

### 5. [Takeaway, TakeawayFields and TakeawayExit](../app/reflection/_components/5-takeaway.tsx)

- **Takeaway** receives `start` (Monday string), `initial` (saved text) and `children` (thumbnail content). `text` is the working string, `status` the save message and `busy` the interaction lock. Refs `timer` and `version` delay saves and reject stale feedback. Navigation calls `saveTakeaway`, `move` or `finish` depending on the button.
- **TakeawayFields** receives `text` (string), `busy` (boolean), `children` (ReactNode) and `edit` (callback receiving the entire new string). The caller decides how to save.
- **TakeawayExit** has no props. `ready` enables the header button once mounted. Its HTML `form` attribute connects it to the takeaway form.

[WeekThumbnails](../app/reflection/_components/week-thumbnails.tsx) takes `state` containing `top` and displays ranked pins. [Summary](../app/reflection/_components/6-summary.tsx) takes `state` containing `top` and `notes`, plus `takeaway` (string). Both derive their display from props.

## Sorting controls

Here `board` means the [Board class instance](../app/reflection/_lib/sorting/board.ts) owned by Sort. `i` is a zero-based pin index. Controls call methods on the same model.

| Component | Props | Local behavior |
| --- | --- | --- |
| [GroupRail](../app/reflection/_components/sorting/group-rail.tsx) | `board` | `menu` indexes a group. Refs `actions`, `input` and `rail` point to controls. `carry` remembers the dragged pin and source group for a drop. |
| [GroupPicker](../app/reflection/_components/sorting/group-actions.tsx) | `board` | `picker` references the group chooser. Applies the selection to a group. |
| BoardDialog | `board` | `ref` points to the native dialog. Renders Contents for the model's prompt. |
| Contents | `board` | Chooses controls based on `board.dialog` and sends decisions back. |
| Guide | `persistent` (boolean) | Explains whether progress survives reload. |
| [Pins](../app/reflection/_components/sorting/pin.tsx) | `board` | `tip` identifies a pin and badge. `timer` holds a delayed tooltip action. |
| MembershipTip | `board`, `i`, `badge` (element), `close`, `hold`, `leave` (callbacks) | `ref` positions the tooltip beside the badge. Callbacks dismiss it, keep it open or schedule closing. |
| PinImage | `board`, `i`, `group?` (numeric drag origin) | `failed` selects a generated fallback image. |
| SourceLink | `board`, `i`, `children` (ReactNode) | Looks up the pin's source URL for the nested content. |
| Identity | `group` (BoardGroup) | Displays the group's mark and name. |
| Mark | `icon` (number) | Chooses shape, color and accessible label. |

## Review and development simulation

[Walkthrough](../app/reflection/_components/walkthrough.tsx) receives `board` (return URL), `dates` (label), `pins` and `categories` (arrays), `visual?` (Group array), `initial` (takeaway string), `drafts` (answers keyed by pin ID) and `simulation?` (boolean). Reflection, Simulate or SimulationReview supplies them.

Its local `visual`, `drafts` and `text` hold working copies. `current` is the screen key and `go` changes it. `sections` groups steps, `path` flattens them and `blocked` checks progress. `result` tracks opening a simulation summary or a storage failure.

| Component | Props and behavior |
| --- | --- |
| [Simulate](../app/reflection/simulate/page.tsx) | `searchParams` accepts optional `week` as a string or list. Live `data` supplies saved weeks. Combines selected pins by block ID or supplies samples. |
| [WeekPicker](../app/reflection/simulate/_components/week-picker.tsx) | `weeks` contains start and label strings. `selected` holds checked dates, submitted as repeated URL parameters. |
| [SimulationBoard](../app/reflection/simulate/_components/summary.tsx) | Receives BoardProps (`start`, `dates`, `weeks`, `result?`, `view?`) from Home and merges the session result into Board. |
| SimulationReview | Receives `board` (return URL) from Reflection and reconstructs Walkthrough props from the session result. |

Both wrappers call `useSimulation(board)`. Its `simulation` state starts at null, then holds the parsed session data. A missing entry sends the user back to the board.
